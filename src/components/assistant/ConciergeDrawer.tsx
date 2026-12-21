'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { X, Send, MessageCircle, ArrowRight, Mic, MicOff, Volume2, VolumeX, RotateCcw, Camera, ChevronDown, Truck } from 'lucide-react';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { ordersAPI } from '@/lib/api';
import AssistantOrb from './AssistantOrb';
import { isBottomNavHidden } from '@/components/MobileBottomNav';
import { useUIStore } from '@/stores/uiStore';
import { useViewedGroups } from '@/components/home/mobile/personal';
import { getImageUrl } from '@/lib/image';
import ConciergeProductRow, { AssistantProduct } from './ConciergeProductRow';
import ConciergeOrderCard, { AssistantOrder } from './ConciergeOrderCard';
import { recordAssistantInteraction, getOrCreateAssistantSessionId } from '@/lib/assistant/assistant-analytics';

export interface QuickReplyOption {
    label: string;
    query: string;
    isCheckout?: boolean;
}

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    imageUrl?: string;
    products?: AssistantProduct[];
    orders?: AssistantOrder[];
    isSourcingPrompt?: boolean;
    actionLink?: {
        label: string;
        href: string;
    };
    quickReplies?: QuickReplyOption[];
}

const QUICK_NAV = [
    { label: "Browse catalog", query: "Browse catalog" },
    { label: "Check my cart", query: "Check my cart" },
    { label: "Track my order", query: "Track my order" },
    { label: "Order from China", query: "Order from China" },
];

function renderStyledTokens(str: string) {
    const parts = str.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return (
                <strong key={i} className="font-semibold text-slate-800 dark:text-slate-100">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        if (part.startsWith('*') && part.endsWith('*')) {
            return (
                <em key={i} className="italic text-slate-600 dark:text-slate-400">
                    {part.slice(1, -1)}
                </em>
            );
        }
        return part;
    });
}

function FormattedConciergeMessage({ content, isUser }: { content: string; isUser: boolean }) {
    if (isUser) {
        return <div className="whitespace-pre-wrap">{content}</div>;
    }

    // 1. Clean markdown pipe tables if any leaked
    let text = content;
    if (text.includes('|') && /\|[\s-:]+\|/.test(text)) {
        const pipeIdx = text.indexOf('|');
        if (pipeIdx > -1) {
            const intro = text.slice(0, pipeIdx).trim();
            text = intro.length > 5 ? intro : "Here are your recent orders on record:";
        }
    }

    // 2. Normalize inline bullet patterns: " - **" -> "\n• **", " - " -> "\n• "
    text = text.replace(/\s+-\s+\*\*/g, '\n• **');
    text = text.replace(/\s+-\s+/g, '\n• ');
    text = text.replace(/([.!?])\s+•\s+/g, '$1\n• ');

    // 3. Split into lines
    const rawLines = text.split('\n').map(l => l.trim()).filter(Boolean);

    return (
        <div className="space-y-1.5 font-sans leading-relaxed text-xs sm:text-[13px]">
            {rawLines.map((line, idx) => {
                // Header line: "## Heading" or "### Heading"
                if (/^#+\s+/.test(line)) {
                    const headerText = line.replace(/^#+\s+/, '');
                    return (
                        <div key={idx} className="font-semibold text-slate-800 dark:text-slate-100 pt-1">
                            {renderStyledTokens(headerText)}
                        </div>
                    );
                }

                // Bullet point line
                if (line.startsWith('•') || line.startsWith('-') || line.startsWith('*')) {
                    const cleanItem = line.replace(/^[•\-\*]\s*/, '');
                    return (
                        <div key={idx} className="flex items-start gap-2 pl-0.5 text-slate-600 dark:text-slate-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 mt-1.5 shrink-0" />
                            <div className="flex-1">
                                {renderStyledTokens(cleanItem)}
                            </div>
                        </div>
                    );
                }

                // Regular text line
                return (
                    <div key={idx} className="whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                        {renderStyledTokens(line)}
                    </div>
                );
            })}
        </div>
    );
}

export default function ConciergeDrawer() {
    const router = useRouter();
    const pathname = usePathname();
    const isProductPage = Boolean(pathname?.startsWith('/products/') && !pathname.includes('/category/'));
    const currentProductSlug = isProductPage && pathname ? pathname.replace(/^\/products\//, '').split('/')[0] : undefined;
    const [isListening, setIsListening] = useState(false);
    const [isSpeakingId, setIsSpeakingId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const user = useAuthStore(state => state.user);
    const isAuthenticated = useAuthStore(state => state.isAuthenticated);
    const rawName = user?.first_name?.trim() || (user?.username ? user.username.split('@')[0].trim() : '');
    const firstName = rawName ? rawName.charAt(0).toUpperCase() + rawName.slice(1) : '';

    const STORAGE_KEY = 'li_concierge_messages_v2';
    // Shared with the mobile bottom nav, whose Miss London tab opens and closes her
    const isOpen = useUIStore(s => s.isAssistantOpen);
    const setIsOpen = useUIStore(s => s.setAssistantOpen);
    const { groups: viewedGroups } = useViewedGroups();
    const cartItems = useCartStore(s => s.cart?.items ?? s.guestItems);
    const cartCount = useCartStore(s => s.itemCount);
    // On phones she docks above the bottom nav instead of sliding over the page
    const docked = !isBottomNavHidden(pathname);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [conciergePhase, setConciergePhase] = useState<'idle' | 'typing_1' | 'typing_2' | 'ready'>('idle');
    const [userOrders, setUserOrders] = useState<any[]>([]);
    const [isMuted, setIsMuted] = useState(false);
    const greetingTimerRef = useRef<NodeJS.Timeout | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Initialize mute preference from localStorage
    useEffect(() => {
        try {
            const savedMute = localStorage.getItem('li_concierge_muted');
            if (savedMute === 'true') setIsMuted(true);
        } catch {}
    }, []);

    const toggleMute = () => {
        const next = !isMuted;
        setIsMuted(next);
        if (next && typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
            setIsSpeakingId(null);
        }
        try {
            localStorage.setItem('li_concierge_muted', String(next));
        } catch {}
    };

    // Pre-cache high-fidelity speech synthesis voices
    const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.speechSynthesis) return;

        const syncVoices = () => {
            const voices = window.speechSynthesis.getVoices();
            if (voices && voices.length > 0) {
                setAvailableVoices(voices);
            }
        };

        syncVoices();
        window.speechSynthesis.onvoiceschanged = syncVoices;

        return () => {
            if (typeof window !== 'undefined' && window.speechSynthesis) {
                window.speechSynthesis.onvoiceschanged = null;
            }
        };
    }, []);

    // Restore session conversation if available
    useEffect(() => {
        try {
            const saved = sessionStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    // Discard stale error sessions
                    const hasOnlyError = parsed.length === 1 && (parsed[0].content?.includes('network issue') || parsed[0].content?.includes('connection pause'));
                    if (!hasOnlyError) {
                        setMessages(parsed);
                        setConciergePhase('ready');
                        return;
                    }
                    sessionStorage.removeItem(STORAGE_KEY);
                }
            }
        } catch {
            // Ignore
        }
    }, []);

    // Persist messages to sessionStorage
    useEffect(() => {
        if (messages.length > 0) {
            try {
                sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
            } catch {
                // Ignore quota
            }
        }
    }, [messages]);

    const handleResetChat = () => {
        try {
            sessionStorage.removeItem(STORAGE_KEY);
        } catch {}
        if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        setIsSpeakingId(null);
        if (greetingTimerRef.current) {
            clearTimeout(greetingTimerRef.current);
            greetingTimerRef.current = null;
        }
        setMessages([]);
        setConciergePhase('idle');
    };

    // Fetch user orders in the background when concierge is open & authenticated
    useEffect(() => {
        if (isOpen && isAuthenticated) {
            ordersAPI.list()
                .then(res => {
                    const results = res.data?.results || res.data || [];
                    const validOrders = Array.isArray(results) ? results : [];
                    setUserOrders(validOrders);
                })
                .catch(err => {
                    console.warn('[Concierge] Error fetching user orders:', err);
                });
        }
    }, [isOpen, isAuthenticated]);

    // Auto-scroll on new message or state change
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isLoading, conciergePhase]);

    // Lock body scroll and apply concierge-open class when drawer is active
    useEffect(() => {
        if (isOpen) {
            document.body.classList.add('concierge-open');
            recordAssistantInteraction('opened');
        } else {
            document.body.classList.remove('concierge-open');
        }
        return () => {
            document.body.classList.remove('concierge-open');
        };
    }, [isOpen]);

    // Going to another page closes her
    const lastPath = useRef(pathname);
    useEffect(() => {
        if (lastPath.current !== pathname) setIsOpen(false);
        lastPath.current = pathname;
    }, [pathname, setIsOpen]);

    // Handle Escape key to close
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                if (typeof window !== 'undefined' && window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                }
                setIsSpeakingId(null);
                setIsOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    // Dynamic context-aware greeting with 1-second human typing delay when opening drawer
    useEffect(() => {
        if (!isOpen) {
            if (greetingTimerRef.current) {
                clearTimeout(greetingTimerRef.current);
                greetingTimerRef.current = null;
            }
            if (messages.length === 0) {
                setConciergePhase('idle');
            }
            return;
        }

        // If drawer is open and we already have messages in history, mark ready
        if (messages.length > 0) {
            setConciergePhase('ready');
            return;
        }

        // Drawer is open and no messages: start 1-second human typing simulation
        setConciergePhase('typing_1');

        if (greetingTimerRef.current) {
            clearTimeout(greetingTimerRef.current);
        }

        greetingTimerRef.current = setTimeout(() => {
            const cartState = useCartStore.getState();
            const cartCount = cartState.itemCount;
            const cartTotal = cartState.cart?.total ?? (cartState.guestItems || []).reduce((s, i) => s + (Number(i.unit_price || i.product?.price || 0) * i.quantity), 0);

            let greetingText = '';
            let dynamicQuickReplies: QuickReplyOption[] = [];

            if (isProductPage && currentProductSlug) {
                greetingText = firstName
                    ? `Hello ${firstName}, I see you're looking at this item. I can help you check color options, verify China shipping and delivery times to Accra, or add it to your cart for you.`
                    : "Hello, I see you're looking at this item. I can help you check color options, verify China shipping and delivery times to Accra, or add it to your cart for you.";
                dynamicQuickReplies = [
                    { label: "Add this to cart", query: "Add this to my cart please" },
                    { label: "China shipping times", query: "How long does shipping take for this item from China?" },
                    { label: "Browse catalog", query: "Browse catalog" },
                    { label: "Track my order", query: "Track my order" }
                ];
            } else if (cartCount > 0) {
                greetingText = firstName
                    ? `Welcome back, ${firstName}. You have ${cartCount} item${cartCount > 1 ? 's' : ''} in your cart (GH₵ ${cartTotal}). Would you like to proceed to checkout or look for matching accessories?`
                    : `Welcome back. You have ${cartCount} item${cartCount > 1 ? 's' : ''} in your cart (GH₵ ${cartTotal}). Would you like to proceed to checkout or look for matching accessories?`;
                dynamicQuickReplies = [
                    { label: "Proceed to checkout", query: "Proceed to checkout", isCheckout: true },
                    { label: "What is in my cart?", query: "What is currently in my cart and my total?" },
                    { label: "Delivery fees across Ghana", query: "How much is delivery across Ghana?" },
                    { label: "Order from China", query: "Order from China" }
                ];
            } else if (pathname === '/track') {
                greetingText = firstName
                    ? `Hello ${firstName}. Tracking a package from China? Send me your order number (e.g. LI-2026...) and I'll pull up live status for you right away.`
                    : "Hello. Tracking a package from China? Send me your order number (e.g. LI-2026...) and I'll pull up live status for you right away.";
                dynamicQuickReplies = [
                    { label: "Track my order", query: "Track my order" },
                    { label: "Browse catalog", query: "Browse catalog" },
                    { label: "How do pre-orders work?", query: "How do pre-orders work?" }
                ];
            } else {
                greetingText = firstName
                    ? `Hello ${firstName}. I am Miss London, your personal shopping assistant at London's Imports. We source directly from China factories to Ghana at direct wholesale prices. How can I help you today?`
                    : "Hello. I am Miss London, your personal shopping assistant at London's Imports. We source directly from China factories to Ghana at direct wholesale prices. How can I help you today?";
                dynamicQuickReplies = [
                    { label: "Browse catalog", query: "Browse catalog" },
                    { label: "Check my cart", query: "Check my cart" },
                    { label: "Track my order", query: "Track my order" },
                    { label: "Order from China", query: "Order from China" }
                ];
            }

            setMessages([
                {
                    id: 'initial',
                    role: 'assistant',
                    content: greetingText,
                    quickReplies: dynamicQuickReplies
                }
            ]);
            setConciergePhase('ready');
            greetingTimerRef.current = null;
        }, 1000);
    }, [isOpen, messages.length, isProductPage, currentProductSlug, pathname, firstName]);

    const selectBestConciergeVoice = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
        if (!voices || voices.length === 0) return null;

        const enVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));
        const candidates = enVoices.length > 0 ? enVoices : voices;

        const scoreVoice = (v: SpeechSynthesisVoice): number => {
            const name = v.name.toLowerCase();
            const lang = v.lang.toLowerCase();
            let score = 0;

            const isNatural = name.includes('natural') || name.includes('online') || name.includes('neural') || name.includes('enhanced');
            const isGB = lang.includes('en-gb') || name.includes('uk') || name.includes('british') || name.includes('united kingdom');
            const isFemale = name.includes('female') || name.includes('sonia') || name.includes('maisie') || 
                             name.includes('libby') || name.includes('jenny') || name.includes('aria') || 
                             name.includes('ava') || name.includes('emma') || name.includes('samantha') || 
                             name.includes('victoria') || name.includes('karen') || name.includes('serena') ||
                             name.includes('moira') || name.includes('ana');

            // Strong penalty for harsh robotic desktop voices
            if (name.includes('desktop') || name.includes('david') || name.includes('mark') || name.includes('george') || name.includes('hazel') || name.includes('zira')) {
                score -= 80;
            }

            // Priority: British Natural / Online female voices match "Miss London" persona best
            if (isNatural && isGB && isFemale) score += 120;
            else if (isNatural && isGB) score += 95;
            else if (isNatural && isFemale) score += 90;
            else if (name.includes('google uk english female')) score += 85;
            else if (name.includes('samantha') || name.includes('victoria') || name.includes('serena') || name.includes('karen')) score += 80;
            else if (isNatural) score += 75;
            else if (isGB && isFemale) score += 70;
            else if (name.includes('google')) score += 65;
            else if (isFemale) score += 55;
            else if (isGB) score += 45;
            else score += 10;

            return score;
        };

        const sorted = [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a));
        return sorted[0] || null;
    };

    const speakMessage = (msgId: string, text: string) => {
        if (isMuted || typeof window === 'undefined' || !window.speechSynthesis) return;

        if (isSpeakingId === msgId) {
            window.speechSynthesis.cancel();
            setIsSpeakingId(null);
            return;
        }

        window.speechSynthesis.cancel();

        // High-fidelity phonetic normalization for natural listening
        const cleanText = text
            // Strip markdown formatting symbols
            .replace(/[*#_~`\[\]()|]/g, ' ')
            // Speak USSD shortcode fluently
            .replace(/\*713\*7453#/g, 'star 7 1 3, star 7 4 5 3, hash')
            // Speak order numbers cleanly (e.g. Order ending in 26446)
            .replace(/\bLI-(\d{8})-(\d{5})\b/gi, 'Order ending in $2')
            .replace(/\bLI-([A-Za-z0-9-]+)\b/gi, 'Order $1')
            // Currency
            .replace(/GH₵\s*([0-9,.]+)/gi, '$1 Ghana Cedis')
            .replace(/GHS\s*([0-9,.]+)/gi, '$1 Ghana Cedis')
            // Common abbreviations
            .replace(/\bMoMo\b/gi, 'Mobile Money')
            .replace(/\bUSSD\b/gi, 'U S S D')
            // Strip web links
            .replace(/https?:\/\/\S+/g, '')
            // Normalize punctuation pauses for calm natural cadence
            .replace(/[:;]/g, ',')
            .replace(/\s+/g, ' ')
            .trim();

        const utterance = new SpeechSynthesisUtterance(cleanText);
        // Pacing: 0.93 rate sounds relaxed, clear, polished, and human
        utterance.rate = 0.93;
        utterance.pitch = 1.02;

        const currentVoices = availableVoices.length > 0 ? availableVoices : (typeof window !== 'undefined' ? window.speechSynthesis.getVoices() : []);
        const chosenVoice = selectBestConciergeVoice(currentVoices);
        if (chosenVoice) {
            utterance.voice = chosenVoice;
        }

        utterance.onstart = () => setIsSpeakingId(msgId);
        utterance.onend = () => setIsSpeakingId(null);
        utterance.onerror = () => setIsSpeakingId(null);

        window.speechSynthesis.speak(utterance);
    };

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (uploadEvent) => {
            const dataUrl = uploadEvent.target?.result as string;
            if (!dataUrl) return;

            const userMsg: Message = {
                id: String(Date.now()),
                role: 'user',
                content: "I have a photo of an item I want to source directly from factories in China. Can you help me find this?",
                imageUrl: dataUrl
            };

            const assistantMsg: Message = {
                id: String(Date.now() + 1),
                role: 'assistant',
                content: "I would love to help you source this! Our procurement team in Guangzhou and Yiwu can match this exact factory product for you at direct wholesale prices.",
                actionLink: {
                    label: "Forward Photo to China Sourcing Team (WhatsApp)",
                    href: `https://wa.me/233545247009?text=${encodeURIComponent(
                        "Hello London's Imports, I want to source a product from China factories. I have attached the reference photo for you."
                    )}`
                },
                quickReplies: [
                    { label: "Browse Catalog", query: "Browse catalog" },
                    { label: "How do China Pre-orders work?", query: "How do pre-orders work?" }
                ]
            };

            setMessages(prev => [...prev, userMsg, assistantMsg]);
        };
        reader.readAsDataURL(file);
        if (e.target) e.target.value = '';
    };

    const handleVoiceInput = () => {
        if (typeof window === 'undefined') return;
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('Voice input is not supported in this browser. Please use Chrome, Edge, or Safari.');
            return;
        }

        try {
            const recognition = new SpeechRecognition();
            recognition.lang = 'en-US';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;

            recognition.onstart = () => setIsListening(true);
            recognition.onend = () => setIsListening(false);
            recognition.onerror = () => setIsListening(false);
            recognition.onresult = (event: any) => {
                const transcript = event.results?.[0]?.[0]?.transcript;
                if (transcript) {
                    setInput(transcript);
                    handleSend(transcript);
                }
            };
            recognition.start();
        } catch {
            setIsListening(false);
        }
    };

    const handleSend = async (userText: string) => {
        const trimmed = userText.trim();
        if (!trimmed || isLoading) return;

        setConciergePhase('ready');

        // Special quick prompt: WhatsApp
        if (/whatsapp/i.test(trimmed)) {
            window.open('https://wa.me/233545247009?text=Hello%20London%27s%20Imports%2C%20I%20am%20inquiring%20about%20a%20product%20order', '_blank');
            return;
        }

        const userMsg: Message = {
            id: String(Date.now()),
            role: 'user',
            content: trimmed
        };

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);
        recordAssistantInteraction('message_sent');

        try {
            // Gather real-time cart context from Zustand store
            const cartState = useCartStore.getState();
            const items = cartState.cart?.items || cartState.guestItems || [];
            const count = cartState.itemCount;
            const total = cartState.cart?.total ?? items.reduce((sum, i) => sum + (Number(i.unit_price || i.product?.price || 0) * i.quantity), 0);
            const cartContext = {
                count,
                total,
                items: items.map(i => ({
                    id: i.id,
                    name: i.product?.name || 'Item',
                    quantity: i.quantity,
                    price: i.unit_price || i.product?.price
                }))
            };

            // Format ordersContext
            const ordersContext = (userOrders || []).map(o => ({
                id: o.id,
                order_number: o.order_number,
                state: o.state,
                state_display: o.state_display,
                total: typeof o.total === 'string' ? parseFloat(o.total) : (o.total || 0),
                amount_paid: typeof o.amount_paid === 'string' ? parseFloat(o.amount_paid) : (o.amount_paid || 0),
                balance_due: typeof o.balance_due === 'string' ? parseFloat(o.balance_due) : (o.balance_due || 0),
                items_count: o.items_count || o.items?.length || 0,
                delivery_window: o.delivery_window || '',
                items: (o.items || []).map((it: any) => ({
                    name: it.product_name || it.product?.name || 'Item',
                    quantity: it.quantity || 1,
                    image: it.product?.image || null
                }))
            }));

            const history = messages.slice(-6).map(m => ({
                role: m.role,
                content: m.content
            }));

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 20000);

            let res: Response;
            try {
                res = await fetch('/api/assistant/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    signal: controller.signal,
                    body: JSON.stringify({
                        message: trimmed,
                        conversationHistory: history,
                        cartContext,
                        userName: firstName,
                        isAuthenticated,
                        ordersContext,
                        currentProductSlug
                    })
                });
            } finally {
                clearTimeout(timeoutId);
            }

            let data: any = null;
            try {
                data = await res.json();
            } catch {
                data = null;
            }

            if (!res.ok) {
                // If the server provided a custom reply (e.g. rate limit notice or length warning), display it!
                if (data && (data.reply || data.error)) {
                    const fallbackMsg = data.reply || data.error;
                    setMessages(prev => [
                        ...prev,
                        {
                            id: String(Date.now() + 1),
                            role: 'assistant',
                            content: fallbackMsg,
                            quickReplies: data.quickReplies || [
                                { label: "Browse Catalog", query: "Browse catalog" },
                                { label: "Chat on WhatsApp", query: "Can I chat with your team on WhatsApp?" }
                            ]
                        }
                    ]);
                    return;
                }
                throw new Error(data?.error || `Server responded with ${res.status}`);
            }

            if (data?.cartAction) {
                if (data.cartAction.action === 'add' && data.cartAction.product) {
                    try {
                        await useCartStore.getState().addToCart(data.cartAction.product, data.cartAction.quantity || 1);
                    } catch (e) {
                        console.warn('[Concierge] Error adding to cart:', e);
                    }
                } else if (data.cartAction.action === 'remove' && data.cartAction.itemId) {
                    try {
                        await useCartStore.getState().removeFromCart(data.cartAction.itemId);
                    } catch (e) {
                        console.warn('[Concierge] Error removing from cart:', e);
                    }
                } else if (data.cartAction.action === 'clear') {
                    try {
                        useCartStore.getState().clearCart();
                    } catch (e) {
                        console.warn('[Concierge] Error clearing cart:', e);
                    }
                }
            }

            const assistantMsg: Message = {
                id: String(Date.now() + 1),
                role: 'assistant',
                content: data?.reply || "I'm right here! Feel free to ask about any product, order, or shipping from China to Ghana.",
                products: data?.products || [],
                orders: data?.orders || [],
                actionLink: data?.actionLink,
                quickReplies: data?.quickReplies
            };

            setMessages(prev => [...prev, assistantMsg]);
        } catch (err: any) {
            console.warn('[Concierge] Error communicating with assistant:', err);
            const isTimeout = err?.name === 'AbortError';
            setMessages(prev => [
                ...prev,
                {
                    id: String(Date.now() + 1),
                    role: 'assistant',
                    content: isTimeout 
                        ? "I took a bit too long to connect to our catalog. Please ask me again or chat directly with our team on WhatsApp!"
                        : "Sorry, I had a brief connection pause. Please tap below to retry, browse our shop, or message us on WhatsApp.",
                    actionLink: {
                        label: "Chat on WhatsApp",
                        href: "https://wa.me/233545247009?text=Hello%20London%27s%20Imports%2C%20I%20need%20assistance%20with%20an%20order"
                    },
                    quickReplies: [
                        { label: "Retry last question", query: trimmed },
                        { label: "Browse catalog", query: "Browse catalog" },
                        { label: "Track my order", query: "Track my order" }
                    ]
                }
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleProductAdded = (product: AssistantProduct) => {
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            const greeting = firstName ? `${firstName}, you` : 'You';
            const assistantMsg: Message = {
                id: String(Date.now()),
                role: 'assistant',
                content: `${greeting} added "${product.name}" to your cart! Would you like to order anything else, or proceed to checkout?`,
                actionLink: {
                    label: "Proceed to Checkout",
                    href: "/checkout"
                },
                quickReplies: [
                    { label: "Proceed to Checkout", query: "Proceed to checkout", isCheckout: true },
                    { label: "Order something else", query: "Order something else" }
                ]
            };
            setMessages(prev => [...prev, assistantMsg]);
        }, 600);
    };

    const closeDrawer = () => {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        setIsSpeakingId(null);
        setIsOpen(false);
    };

    // Before the shopper asks anything she shows a welcome page instead of the chat
    const showWelcome = !messages.some(m => m.role === 'user');
    const firstCartItem = cartItems[0];
    const helpCards: { label: string; query: string; image?: string | null; icon?: React.ReactNode }[] = [
        ...(isProductPage ? [{ label: 'Tell me about this item', query: 'How long does shipping take for this item from China?', icon: <ArrowRight className="w-6 h-6" strokeWidth={1.6} /> }] : []),
        ...(firstCartItem ? [{ label: `Check out my cart (${cartCount} item${cartCount === 1 ? '' : 's'})`, query: 'What is currently in my cart and my total?', image: firstCartItem.product?.image }] : []),
        ...viewedGroups.slice(0, 1).map(g => ({ label: `Keep shopping for ${g.name.toLowerCase()}`, query: `Show me ${g.name}`, image: g.latest.image })),
        { label: 'Track my order', query: 'Track my order', icon: <Truck className="w-6 h-6" strokeWidth={1.6} /> },
        { label: 'Order something from China', query: 'Order from China', icon: <Camera className="w-6 h-6" strokeWidth={1.6} /> },
    ].slice(0, 3);
    const askAway = [
        'What should I treat myself to?',
        'Gift ideas under GH₵ 300',
        'How long does shipping from China take?',
    ];

    return (
        <>
            {/* 1. Floating launcher: the Miss London orb */}
            {!isOpen && (
                // On phones Miss London lives in the bottom nav; the floating orb is for desktop and nav-less pages
                <div className={`${isBottomNavHidden(pathname) ? 'block' : 'hidden md:block'} fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40`}>
                    <button
                        type="button"
                        onClick={() => setIsOpen(true)}
                        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-white/70 dark:bg-slate-900/70 backdrop-blur-md shadow-[0_10px_30px_rgba(2,6,23,0.18)] ring-1 ring-black/5 dark:ring-white/10 hover:scale-105 active:scale-95 transition-transform duration-300 cursor-pointer"
                        aria-label="Chat with Miss London"
                        title="Chat with Miss London"
                    >
                        <AssistantOrb size={48} />
                        {/* Online */}
                        <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
                    </button>
                </div>
            )}

            {/* 2. Slide-Over Editorial Drawer */}
            {isOpen && (
                <div className="fixed inset-0 z-[100] h-dvh max-h-dvh flex justify-end items-start overflow-hidden" role="dialog" aria-modal="true" aria-label="Miss London">
                    {/* Backdrop */}
                    <div 
                        className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
                        onClick={() => setIsOpen(false)}
                        aria-hidden="true"
                    />

                    {/* Drawer Content: on phones a full page docked above the bottom nav */}
                    <div className={`relative w-full sm:w-[440px] bg-white dark:bg-slate-950 flex flex-col z-10 overflow-hidden ${
                        docked
                            ? 'h-[calc(100dvh-56px-env(safe-area-inset-bottom))] md:h-dvh animate-in slide-in-from-bottom-6 fade-in md:slide-in-from-right md:slide-in-from-bottom-0 duration-200 md:border-l md:border-slate-200 md:dark:border-slate-800 md:shadow-2xl'
                            : 'h-dvh max-h-dvh border-l border-slate-200 dark:border-slate-800 shadow-2xl animate-in slide-in-from-right duration-200'
                    }`}>
                        {/* Header */}
                        <div className="h-14 px-2 sm:px-3 flex items-center justify-between shrink-0 bg-white dark:bg-slate-950">
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={closeDrawer}
                                    className="w-10 h-10 rounded-full flex items-center justify-center text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                                    aria-label="Close Miss London"
                                >
                                    <ChevronDown className="w-6 h-6 md:hidden" strokeWidth={2.2} />
                                    <X className="w-5 h-5 hidden md:block" />
                                </button>
                                <AssistantOrb size={26} />
                                <h2 className="text-[19px] font-serif text-sky-700 dark:text-sky-300 leading-none tracking-tight">
                                    Miss London <span className="font-sans text-[15px] text-slate-500 dark:text-slate-400">for shopping</span>
                                </h2>
                            </div>
                            <div className="flex items-center">
                                <button
                                    type="button"
                                    onClick={handleResetChat}
                                    className="w-10 h-10 rounded-full flex items-center justify-center text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                                    aria-label="Start a new conversation"
                                    title="Start a new conversation"
                                >
                                    <RotateCcw className="w-[19px] h-[19px]" />
                                </button>
                                <button
                                    type="button"
                                    onClick={toggleMute}
                                    className="w-10 h-10 rounded-full flex items-center justify-center text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                                    aria-label={isMuted ? "Unmute voice responses" : "Mute voice responses"}
                                    title={isMuted ? "Unmute voice responses" : "Mute voice responses"}
                                >
                                    {isMuted ? <VolumeX className="w-[19px] h-[19px]" /> : <Volume2 className="w-[19px] h-[19px]" />}
                                </button>
                            </div>
                        </div>

                        {/* Messages Area */}
                        <div 
                            ref={scrollRef}
                            className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 no-scrollbar"
                        >
                            {showWelcome && (
                                <div className="pt-2 pb-4 animate-in fade-in duration-300">
                                    <p className="text-[17px] font-bold text-slate-900 dark:text-white">
                                        {firstName ? `Welcome back, ${firstName}!` : "Hello, I'm Miss London!"}
                                    </p>
                                    <p className="text-[14.5px] text-slate-600 dark:text-slate-400 mt-0.5">
                                        {firstName ? 'Your personal shopper at London\'s Imports.' : (
                                            <>Your personal shopper. <button type="button" onClick={() => { setIsOpen(false); router.push('/login'); }} className="text-sky-700 dark:text-sky-400 cursor-pointer">Sign in</button> for help with your orders.</>
                                        )}
                                    </p>

                                    <p className="text-[17px] font-bold text-slate-900 dark:text-white mt-7 mb-3">How can I help?</p>
                                    <div className="space-y-3">
                                        {helpCards.map(card => (
                                            <button
                                                key={card.label}
                                                type="button"
                                                onClick={() => handleSend(card.query)}
                                                className="w-full flex items-center gap-4 min-h-[68px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-left active:bg-slate-50 dark:active:bg-slate-800 transition-colors cursor-pointer"
                                            >
                                                <span className="relative w-12 h-12 shrink-0 flex items-center justify-center text-sky-700 dark:text-sky-400">
                                                    {card.image ? (
                                                        <Image src={getImageUrl(card.image)} alt="" fill sizes="48px" className="object-contain" />
                                                    ) : card.icon}
                                                </span>
                                                <span className="text-[15.5px] font-semibold text-slate-900 dark:text-white leading-snug">{card.label}</span>
                                            </button>
                                        ))}
                                    </div>

                                    <p className="text-[17px] font-bold text-slate-900 dark:text-white mt-7 mb-3">Questions while you shop? Ask away!</p>
                                    <div className="flex flex-col items-start gap-2.5">
                                        {askAway.map(q => (
                                            <button
                                                key={q}
                                                type="button"
                                                onClick={() => handleSend(q)}
                                                className="px-3.5 py-1.5 rounded-full bg-sky-100 hover:bg-sky-200 dark:bg-sky-950 dark:hover:bg-sky-900 text-[14.5px] text-slate-900 dark:text-sky-100 text-left transition-colors cursor-pointer"
                                            >
                                                {q}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {!showWelcome && messages.filter(m => m.id !== 'initial').map(msg => (
                                <div 
                                    key={msg.id}
                                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                                >
                                    {/* Text Bubble */}
                                    <div
                                        className={`max-w-[85%] text-xs sm:text-[13px] leading-relaxed p-3.5 rounded-2xl ${
                                            msg.role === 'user'
                                                ? 'bg-slate-800 text-slate-50 dark:bg-slate-100 dark:text-slate-900 rounded-tr-xs font-sans shadow-xs'
                                                : 'bg-slate-100/90 dark:bg-slate-900 text-slate-700 dark:text-slate-300 rounded-tl-xs border border-slate-200/60 dark:border-slate-800 font-sans'
                                        }`}
                                    >
                                        {msg.imageUrl && (
                                            <div className="relative w-36 h-36 rounded-lg overflow-hidden mb-2 border border-slate-200 dark:border-slate-700">
                                                <Image 
                                                    src={msg.imageUrl} 
                                                    alt="Sourcing reference" 
                                                    fill 
                                                    className="object-cover" 
                                                />
                                            </div>
                                        )}
                                        <FormattedConciergeMessage content={msg.content} isUser={msg.role === 'user'} />
                                        {msg.role === 'assistant' && (
                                            <div className="flex items-center justify-end mt-1.5 pt-1.5 border-t border-slate-200/50 dark:border-slate-800/50">
                                                <button
                                                    type="button"
                                                    onClick={() => speakMessage(msg.id, msg.content)}
                                                    className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer py-0.5 px-1 rounded-sm hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                                                    aria-label="Listen to response"
                                                    title={isSpeakingId === msg.id ? "Stop voice" : "Listen aloud"}
                                                >
                                                    {isSpeakingId === msg.id ? (
                                                        <>
                                                            <VolumeX className="w-3 h-3 text-rose-500 animate-pulse" />
                                                            <span className="text-[9px] text-rose-500 font-medium">Stop</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Volume2 className="w-3 h-3" />
                                                            <span className="text-[9px]">Listen</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Action Link button (Primary Action - only if no order cards) */}
                                    {msg.actionLink && (!msg.orders || msg.orders.length === 0) && (
                                        <div className="mt-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsOpen(false);
                                                        router.push(msg.actionLink!.href);
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white text-xs font-medium hover:opacity-95 active:scale-95 transition-all cursor-pointer"
                                                >
                                                    <span>{msg.actionLink.label}</span>
                                                    <ArrowRight className="w-3.5 h-3.5" />
                                                </button>
                                        </div>
                                    )}

                                    {/* Quick Reply Pills (Quiet Minimalist Chips) */}
                                    {msg.quickReplies && msg.quickReplies.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            {msg.quickReplies
                                                .filter((replyOpt) => {
                                                    // When orders are shown, suppress redundant order action pills
                                                    if (msg.orders && msg.orders.length > 0) {
                                                        const q = replyOpt.query.toLowerCase();
                                                        if (q.includes('pay') || q.includes('track') || q.includes('order')) {
                                                            return false;
                                                        }
                                                    }
                                                    if (msg.actionLink && replyOpt.label.toLowerCase() === msg.actionLink.label.toLowerCase()) {
                                                        return false;
                                                    }
                                                    return true;
                                                })
                                                .map((replyOpt) => {
                                                    const isCheckout = replyOpt.isCheckout || /proceed to checkout/i.test(replyOpt.query);
                                                    const isBrowse = /browse(\s+our|\s+the)?\s+catalog/i.test(replyOpt.label) || /browse(\s+our|\s+the)?\s+catalog/i.test(replyOpt.query);
                                                    return (
                                                        <button
                                                            key={replyOpt.label}
                                                            type="button"
                                                            onClick={() => {
                                                                if (isCheckout) {
                                                                    setIsOpen(false);
                                                                    router.push('/checkout');
                                                                } else if (isBrowse) {
                                                                    handleSend("Browse catalog");
                                                                } else {
                                                                    handleSend(replyOpt.query);
                                                                }
                                                            }}
                                                            className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100/90 hover:bg-slate-200/90 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                                                        >
                                                            <span>{replyOpt.label}</span>
                                                        </button>
                                                    );
                                                })}
                                        </div>
                                    )}

                                    {/* Orders Cards */}
                                    {msg.orders && msg.orders.length > 0 && (
                                        <div className="w-full mt-3 space-y-2">
                                            <div className="text-[10px] font-medium tracking-wide uppercase text-slate-400 dark:text-slate-500 px-0.5">
                                                Orders ({msg.orders.length})
                                            </div>
                                            {msg.orders.map(order => (
                                                <ConciergeOrderCard
                                                    key={order.order_number}
                                                    order={order}
                                                    onTrack={(orderNumber) => handleSend(`Track order ${orderNumber}`)}
                                                    onCloseDrawer={() => setIsOpen(false)}
                                                />
                                            ))}
                                        </div>
                                    )}

                                    {/* Products Staging Cards */}
                                    {msg.products && msg.products.length > 0 && (
                                        <div className="w-full mt-3 space-y-2">
                                            <div className="text-[9px] font-semibold tracking-widest uppercase text-slate-400 dark:text-slate-500 px-1">
                                                VERIFIED MATCHES ({msg.products.length})
                                            </div>
                                            {msg.products.map(product => (
                                                <ConciergeProductRow 
                                                    key={product.id} 
                                                    product={product} 
                                                    onAdded={handleProductAdded}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}

                            {/* Greeting Typing Simulator (1s Human Delay) */}
                            {!showWelcome && (conciergePhase === 'typing_1' || conciergePhase === 'typing_2') && (
                                <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-xs text-slate-500 font-medium w-fit animate-in fade-in duration-300">
                                    <AssistantOrb size={20} />
                                    <span className="font-semibold text-slate-700 dark:text-slate-300">Miss London is typing</span>
                                    <span className="flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse [animation-delay:200ms]" />
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse [animation-delay:400ms]" />
                                    </span>
                                </div>
                            )}

                            {/* In-Chat Response Typing Indicator */}
                            {isLoading && (
                                <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 w-fit animate-in fade-in duration-200">
                                    <AssistantOrb size={20} />
                                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">Miss London is typing</span>
                                    <span className="flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse [animation-delay:200ms]" />
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse [animation-delay:400ms]" />
                                    </span>
                                </div>
                            )}

                            {/* Quick Navigation - Options */}
                            {!showWelcome && conciergePhase === 'ready' && messages.length <= 2 && !isLoading && (
                                <div className="w-full pt-1 animate-in fade-in duration-300">
                                    <div className="flex flex-col gap-2 w-full">
                                        {QUICK_NAV.map(nav => (
                                            <button
                                                key={nav.label}
                                                type="button"
                                                onClick={() => handleSend(nav.label)}
                                                className="w-full flex items-center justify-between text-left px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition-all group active:scale-[0.99] shadow-2xs"
                                            >
                                                <span className="font-medium text-slate-700 dark:text-slate-300">{nav.label}</span>
                                                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-all shrink-0" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer / Input Area */}
                        <div className={`px-3.5 pt-3.5 sm:px-4 sm:pt-4 bg-white dark:bg-slate-950 shrink-0 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 shadow-[0_-6px_20px_rgba(15,23,42,0.06)] ${docked ? 'pb-3 md:pb-[max(1rem,env(safe-area-inset-bottom))]' : 'pb-[max(0.875rem,env(safe-area-inset-bottom))]'}`}>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSend(input);
                                }}
                                className="relative flex items-center w-full"
                            >
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Ask a shopping question"
                                    aria-label="Ask Miss London a shopping question"
                                    className="w-full h-12 pl-4 pr-28 text-[16px] bg-slate-100/90 dark:bg-slate-900 border border-transparent rounded-full text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-slate-600 dark:focus:border-slate-400 focus:bg-white dark:focus:bg-slate-900 transition-all shadow-2xs"
                                />
                                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-all cursor-pointer"
                                        aria-label="Upload photo to source from China"
                                        title="Upload photo to source from China"
                                    >
                                        <Camera className="w-3.5 h-3.5" />
                                    </button>
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        onChange={handleImageSelect} 
                                        accept="image/*" 
                                        className="hidden" 
                                    />
                                    <button
                                        type="button"
                                        onClick={handleVoiceInput}
                                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all ${
                                            isListening
                                                ? 'bg-rose-500 text-white animate-pulse'
                                                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                        }`}
                                        aria-label="Voice input"
                                        title="Speak to Miss London"
                                    >
                                        {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!input.trim() || isLoading}
                                        className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white disabled:opacity-25 disabled:pointer-events-none active:scale-95 transition-all shadow-xs shrink-0"
                                        aria-label="Send message"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </form>
                            <div className="flex items-center justify-between text-[10px] sm:text-[9px] text-slate-400 dark:text-slate-500 mt-2 px-1">
                                <span>Prices in Ghana Cedis (GH₵)</span>
                                <div className="flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
                                    <MessageCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-500 shrink-0" />
                                    <span>WhatsApp:</span>
                                    <a 
                                        href={`https://wa.me/233545247009?text=${encodeURIComponent(
                                            `Hello London's Imports, I am inquiring with Miss London${firstName ? ` (${firstName})` : ''} regarding an order or product sourcing.`
                                        )}`}
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="hover:underline text-slate-700 dark:text-slate-300 font-medium"
                                        title="Primary WhatsApp: +233 54 524 7009"
                                    >
                                        054 524 7009
                                    </a>
                                    <span>•</span>
                                    <a 
                                        href={`https://wa.me/233545142658?text=${encodeURIComponent(
                                            `Hello London's Imports, I am reaching out on your backup line regarding an order or product sourcing.`
                                        )}`}
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="hover:underline text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                        title="Secondary/Backup Line: +233 54 514 2658"
                                    >
                                        Line 2
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export { ConciergeDrawer };
