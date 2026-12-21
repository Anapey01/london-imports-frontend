'use client';

import { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCartStore, type CartItem } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import Image from 'next/image';
import { ordersAPI, paymentsAPI } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { trackBeginCheckout, trackPurchase, trackAddShippingInfo, trackAddPaymentInfo, trackWhatsAppContact, trackCheckoutError, trackPaymentLifecycle, trackEvent } from '@/lib/analytics';
import { ExtendedCart, BackendError, type OrderItem } from '@/types';
import { AlertCircle, ShoppingBag } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { getAssistantAttribution, markAssistantSessionConverted } from '@/lib/assistant/assistant-analytics';

import CheckoutSkeleton from '@/components/checkout/CheckoutSkeleton';

// New Component Imports
import CheckoutHeader from '@/components/checkout/CheckoutHeader';
import ResumeOrderNotice from '@/components/checkout/ResumeOrderNotice';
import DeliveryDetails from '@/components/checkout/DeliveryDetails';
import PaymentMethodSelector from '@/components/checkout/PaymentMethodSelector';
import OrderSummary from '@/components/checkout/OrderSummary';
import ReviewItemsStep from '@/components/checkout/ReviewItemsStep';
import HubtelOnsiteModal from '@/components/checkout/HubtelOnsiteModal';
import { useToast } from '@/components/Toast';

// Paystack types for global window
interface PaystackResponse {
    reference: string;
    status: string;
    message: string;
    transaction: string;
    trxref: string;
}

interface PaystackOptions {
    key: string;
    email: string;
    amount: number;
    currency: string;
    ref: string;
    metadata?: {
        custom_fields: Array<{
            display_name: string;
            variable_name: string;
            value: string;
        }>;
    };
    callback: (response: PaystackResponse) => void;
    onClose: () => void;
}

declare global {
    interface Window {
        PaystackPop: {
            setup: (options: PaystackOptions) => {
                openIframe: () => void;
            };
        };
    }
}
    
type CheckoutViewData = {
    items: (CartItem | OrderItem)[]; 
    subtotal: number;
    total: number;
    delivery_fee: number;
    order_number?: string;
    id?: string;
    amount_paid?: number;
};

function CheckoutPage() {
    const router = useRouter();
    const { showToast } = useToast();
    const formRef = useRef<HTMLFormElement>(null);
    const { cart, fetchCart, clearCart, selectedItemIds, guestItems, isLoading: cartLoading, isMerging } = useCartStore();
    const { user, isAuthenticated, isLoading: authLoading, fetchUser } = useAuthStore();

    const [isLoading, setIsLoading] = useState(false);
    const [isPaystackLoaded, setIsPaystackLoaded] = useState(false);
    const [error, setError] = useState('');
    
    // Toggle Gateway
    const isHubtel = process.env.NEXT_PUBLIC_PAYMENT_GATEWAY !== 'PAYSTACK';
    const [paymentType, setPaymentType] = useState<'FULL' | 'DEPOSIT' | 'CUSTOM' | 'BALANCE' | 'WHATSAPP'>('FULL');
    const [customAmount, setCustomAmount] = useState('');

    const [activeStep, setActiveStep] = useState(1);
    const [checkoutOrder, setCheckoutOrder] = useState<ExtendedCart | null>(null);
    const [delivery, setDelivery] = useState<{
        address: string;
        city: string;
        region: string;
        delivery_gps: string;
        notes: string;
    }>({
        address: '',
        city: '',
        region: '',
        delivery_gps: '',
        notes: '',
    });

    const hasTrackedCheckout = useRef(false);
    const hasTrackedShipping = useRef(false);
    const hasTrackedPayment = useRef(false);

    // Auto-dismiss error state
    useEffect(() => {
        if (error) {
            const timer = setTimeout(() => setError(''), 4000);
            return () => clearTimeout(timer);
        }
    }, [error]);

    const [hubtelSession, setHubtelSession] = useState<{
        isOpen: boolean;
        checkoutUrl: string;
        orderNumber: string;
        clientReference: string;
        amount: number;
    } | null>(null);

    // Failsafe: Never allow cartLoading to block checkout for more than 3 seconds
    useEffect(() => {
        if (cartLoading) {
            const timer = setTimeout(() => {
                useCartStore.setState({ isLoading: false, isFetching: false });
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [cartLoading]);    
    // 4. Conversion Velocity: Step Timers
    const stepStartTime = useRef(Date.now());
    const prevStep = useRef(activeStep);

    const searchParams = useSearchParams();
    const orderNumberParam = searchParams.get('order');
    const buyNowSlug = searchParams.get('buyNow');

    const currentOrderData = useMemo((): CheckoutViewData => {
        if (checkoutOrder) return checkoutOrder as unknown as CheckoutViewData;
        
        if (cart && buyNowSlug) {
            const buyNowItem = cart.items.find(item => item.product.slug === buyNowSlug);
            if (buyNowItem) {
                return {
                    ...cart,
                    items: [buyNowItem],
                    subtotal: Number(buyNowItem.total_price),
                    total: Number(buyNowItem.total_price),
                };
            }
        }
        
        if (cart) return cart as CheckoutViewData;
        
        // Fallback for Guest Items (if not authenticated or during sync)
        if (guestItems.length > 0) {
            // If Buy Now is active, filter to only that product even for guests
            if (buyNowSlug) {
                const buyNowItem = guestItems.find(item => item.product.slug === buyNowSlug);
                if (buyNowItem) {
                    return {
                        items: [buyNowItem],
                        subtotal: Number(buyNowItem.total_price),
                        total: Number(buyNowItem.total_price),
                        delivery_fee: 0,
                    } as CheckoutViewData;
                }
            }

            const subtotal = guestItems.reduce((sum, i) => sum + (Number(i.unit_price || 0) * i.quantity), 0);
            return {
                items: guestItems,
                subtotal: subtotal,
                total: subtotal, // Shipping calculated at next step
                delivery_fee: 0,
            } as CheckoutViewData;
        }

        return { items: [], total: 0, subtotal: 0, delivery_fee: 0 } as CheckoutViewData;
    }, [checkoutOrder, cart, guestItems, buyNowSlug]);

    useEffect(() => {
        if (delivery.address && delivery.city && delivery.region && activeStep === 1) {
            if (!hasTrackedShipping.current) {
                trackAddShippingInfo(currentOrderData);
                hasTrackedShipping.current = true;
            }
        }
    }, [delivery, activeStep, currentOrderData]);

    const [saveAddress, setSaveAddress] = useState(false);

    useEffect(() => {
        if (isAuthenticated) {
            fetchCart();
        }
    }, [isAuthenticated, fetchCart]);

    // Sync Guard: If we are logged in but still have guest items, force a re-fetch/sync
    useEffect(() => {
        if (isAuthenticated && guestItems.length > 0 && !isMerging && !cartLoading) {
            console.info("[Checkout] Local items detected in authenticated session. Triggering high-priority sync...");
            fetchCart();
        }
    }, [isAuthenticated, guestItems.length, isMerging, cartLoading, fetchCart]);

    useEffect(() => {
        if (cart && cart.items.length > 0 && !hasTrackedCheckout.current) {
            trackBeginCheckout(cart);
            hasTrackedCheckout.current = true;
        }
    }, [cart]);

    useEffect(() => {
        if (isPaystackLoaded || isHubtel) return;

        const scriptId = 'paystack-inline-js';
        if (document.getElementById(scriptId)) {
            if (window.PaystackPop) setIsPaystackLoaded(true);
            return;
        }

        const script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://js.paystack.co/v1/inline.js';
        script.async = true;
        script.onload = () => {
            setIsPaystackLoaded(true);
        };
        document.body.appendChild(script);
    }, [isPaystackLoaded, isHubtel]);

    useEffect(() => {
        if (orderNumberParam && isAuthenticated) {
            ordersAPI.detail(orderNumberParam)
                .then((res: { data: ExtendedCart }) => {
                    const orderItem = res.data;
                    setCheckoutOrder(orderItem);
                    if (orderItem.delivery_address) {
                        setDelivery({
                            address: orderItem.delivery_address,
                            city: orderItem.delivery_city || '',
                            region: orderItem.delivery_region || '',
                            delivery_gps: orderItem.delivery_gps || '',
                            notes: orderItem.customer_notes || ''
                        });
                        setActiveStep(2);
                    }
                })
                .catch((err: BackendError) => {
                    console.error("Order fetch error:", err);
                    setError('Could not load order details');
                });
        } else if (!orderNumberParam && isAuthenticated && user) {
            const saved = sessionStorage.getItem('londons_checkout_delivery');
            if (saved) {
                try {
                    setDelivery(JSON.parse(saved));
                } catch (e) { console.error("Failed to parse saved checkout", e); }
            }

            setDelivery(prev => {
                if (prev.address) return prev;
                return {
                    ...prev,
                    address: user.address || '',
                    city: user.city || '',
                    region: user.region || '',
                    delivery_gps: user.ghana_post_gps || ''
                };
            });
        }
    }, [orderNumberParam, isAuthenticated, user]);

    useEffect(() => {
        if (!orderNumberParam && delivery.address) {
            sessionStorage.setItem('londons_checkout_delivery', JSON.stringify(delivery));
        }
    }, [delivery, orderNumberParam]);

    const paymentAmount = useMemo(() => {
        const selSubtotal = (currentOrderData.items || [])
            .filter((i: CartItem | OrderItem) => {
                if (checkoutOrder || orderNumberParam) return true;
                if (selectedItemIds.length === 0) return true; // DEFAULT TO ALL
                return selectedItemIds.includes(i.id);
            })
            .reduce((sum: number, i: CartItem | OrderItem) => sum + (Number(i.unit_price || 0) * i.quantity), 0);
            
        // CRITICAL: Coerce all values to Numbers to prevent string concatenation ("860" + "0" = "8600")
        // AMAZON-STANDARD: Always calculate subtotal from visible items. 
        // We no longer trust stale "totals" from the server during checkout.
        const subtotal = selSubtotal;
        const delivery = Number(checkoutOrder?.delivery_fee || currentOrderData.delivery_fee || 0);
        const totalValue = subtotal + delivery;
        
        const totalPaid = checkoutOrder ? Number(checkoutOrder.amount_paid || 0) : 0;
        const balanceDue = Math.max(0, totalValue - totalPaid);

        if (paymentType === 'BALANCE') return balanceDue;
        if (paymentType === 'DEPOSIT') return totalValue - delivery; // Full Payment (Minus Shipping Fee)
        if (paymentType === 'CUSTOM' && customAmount) return parseFloat(customAmount);
        if (paymentType === 'WHATSAPP') return 0;
        return balanceDue;
    }, [paymentType, currentOrderData, customAmount, checkoutOrder, selectedItemIds, orderNumberParam]);
    useEffect(() => {
        const now = Date.now();
        const duration = Math.round((now - stepStartTime.current) / 1000);
        
        if (prevStep.current !== activeStep) {
            trackEvent('checkout_step_duration', {
                step_number: prevStep.current,
                step_name: prevStep.current === 1 ? 'Delivery' : prevStep.current === 2 ? 'Payment' : 'Review',
                duration_seconds: duration
            });
            stepStartTime.current = now;
            prevStep.current = activeStep;
        }
    }, [activeStep]);

    useEffect(() => {
        // Only log if we are certain the cart is empty after loading
        // We removed the auto-redirect to prevent jarring UX and race conditions
        const buyNowSlug = searchParams.get('buyNow');
        if (!checkoutOrder && !orderNumberParam && !buyNowSlug && (currentOrderData.items?.length || 0) === 0) {
            console.info("[Checkout] No items detected. Displaying empty state.");
        }
    }, [currentOrderData.items, authLoading, cartLoading, isMerging, selectedItemIds, checkoutOrder, orderNumberParam, isLoading, router, searchParams]);

    // When someone stops paying, put the items back in their cart unless the payment went through.
    const returnItemsToCart = async (orderNum: string, clientRef?: string) => {
        if (!orderNum) return;
        if (orderNumberParam) {
            showToast('Payment stopped. Your order is saved in My orders.', 'info');
            return;
        }
        try {
            const { data } = await ordersAPI.restoreToCart(orderNum);
            if (data.paid) {
                clearCart();
                router.push(`/checkout/success?order_number=${orderNum}&method=hubtel${clientRef ? `&client_reference=${clientRef}` : ''}`);
                return;
            }
            if (data.restored) {
                setCheckoutOrder(null);
                await fetchCart();
                showToast('Payment stopped. Your items are back in your cart.', 'info');
                return;
            }
        } catch {
            // fall through to the message below
        }
        showToast(`Payment stopped. Your items are saved in My orders as order #${orderNum}.`, 'info');
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        
        if (isLoading || isMerging) return;
        setError('');
        setIsLoading(true);

        const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || 'pk_test_7f1c1f3074d6438db02c462788e9ebc9dfd6c0b9';

        if (!publicKey) {
            setError('Payment configuration is missing. Please contact support.');
            setIsLoading(false);
            return;
        }

        if (!isAuthenticated || !user?.email) {
            setError('Please sign in to finish your purchase.');
            setIsLoading(false);
            setTimeout(() => {
                router.push(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
            }, 3000);
            return;
        }

        if (paymentType === 'CUSTOM' && (!customAmount || parseFloat(customAmount) <= 0)) {
            setError('Please enter a valid installment amount');
            setIsLoading(false);
            return;
        }

        try {
            // Client-side validation
            if (!delivery.address || !delivery.city || !delivery.region) {
                setError('Please complete your shipping address first.');
                setIsLoading(false);
                setActiveStep(1);
                return;
            }

            // 1. SIMPLE SYNC: Only fetch if we have guest items to bridge
            if (isAuthenticated && guestItems.length > 0) {
                await fetchCart();
            }

            const freshCart = useCartStore.getState().cart;
            
            // LOGIC FIX: If we are resuming an order, we use its items, NOT the cart store.
            // This prevents "Empty Basket" errors when paying from the dashboard.
            let targetItemIds: string[] = [];
            
            if (orderNumberParam && checkoutOrder) {
                targetItemIds = (checkoutOrder.items || []).map(i => i.id);
            } else {
                targetItemIds = Array.from(selectedItemIds).filter(id => !id.startsWith('guest_'));
                
                // If no items selected, default to all from the fresh cart
                if (targetItemIds.length === 0 && freshCart && (freshCart.items?.length || 0) > 0) {
                    targetItemIds = freshCart.items.map(i => i.id);
                }
                
                if (buyNowSlug && freshCart) {
                    const buyNowItem = freshCart.items.find(item => item.product.slug === buyNowSlug);
                    if (buyNowItem) targetItemIds = [buyNowItem.id];
                }
            }
            
            if (targetItemIds.length === 0 && !orderNumberParam) {
                setError('Your basket is empty on the server. Please try adding items again.');
                setIsLoading(false);
                return;
            }

            const assistantAttribution = getAssistantAttribution();
            const orderPayload = {
                item_ids: targetItemIds,
                order_number: checkoutOrder?.order_number || orderNumberParam || undefined,
                delivery_address: delivery.address,
                delivery_city: delivery.city,
                delivery_region: delivery.region,
                delivery_gps: delivery.delivery_gps,
                save_address: saveAddress,
                customer_notes: delivery.notes,
                payment_type: paymentType === 'BALANCE' ? 'FULL' : paymentType,
                custom_amount: paymentType === 'CUSTOM' ? parseFloat(customAmount) : undefined,
                assistant_metadata: assistantAttribution.engaged ? assistantAttribution : undefined,
            };

            const res = await ordersAPI.checkout(orderPayload);
            const orderToPay = res.data.order || res.data;
            setCheckoutOrder(orderToPay);

            if (currentOrderData) {
                if (!hasTrackedShipping.current) {
                    trackAddShippingInfo(currentOrderData);
                    hasTrackedShipping.current = true;
                }
                if (!hasTrackedPayment.current) {
                    trackAddPaymentInfo(currentOrderData, paymentType);
                    hasTrackedPayment.current = true;
                }
            }

            if (paymentType === 'WHATSAPP') {
                markAssistantSessionConverted();
                trackWhatsAppContact(orderToPay?.items?.[0]?.product?.name || 'Order', 'purchase');
                const message = encodeURIComponent(`Hi, I'd like to pay for my order #${orderToPay?.order_number}. Total: ${formatPrice(orderToPay?.total || 0)}.`);
                window.open(`https://wa.me/${siteConfig.concierge}?text=${message}`, '_blank');
                router.push(`/checkout/success?order_number=${orderToPay?.order_number}&method=whatsapp`);
                return;
            }

            // BUG-17 FIX: Guard against zero/negative payment amounts before opening gateway
            if (paymentAmount <= 0) {
                setError('Payment amount is invalid. Please refresh and try again.');
                setIsLoading(false);
                return;
            }

            if (isHubtel) {
                trackPaymentLifecycle('selection', { provider: 'hubtel', amount: paymentAmount });

                try {
                    const paymentRes = await paymentsAPI.initiateHubtel(orderToPay?.order_number || '', paymentType, paymentAmount);
                    if (paymentRes.data && (paymentRes.data.checkout_direct_url || paymentRes.data.checkout_url)) {
                        const directUrl = paymentRes.data.checkout_direct_url || paymentRes.data.checkout_url;
                        const clientRef = paymentRes.data.client_reference;
                        const orderNum = orderToPay?.order_number || '';

                        trackPaymentLifecycle('authorization', { reference: paymentRes.data.checkout_id, provider: 'hubtel' });
                        
                        if (saveAddress) await fetchUser();
                        sessionStorage.removeItem('londons_checkout_delivery');
                        
                        // ONSITE CHECKOUT: Display Hubtel in modal iframe without leaving Android app
                        setHubtelSession({
                            isOpen: true,
                            checkoutUrl: directUrl,
                            orderNumber: orderNum,
                            clientReference: clientRef,
                            amount: paymentAmount,
                        });
                        setIsLoading(false);
                    } else {
                        throw new Error("Invalid response from payment gateway");
                    }
                } catch (paymentErr: unknown) {
                    const axiosErr = paymentErr as BackendError;
                    const errorData = axiosErr.response?.data;
                    const serverMessage = (typeof errorData === 'object' && errorData !== null)
                        ? (errorData.error || errorData.message || errorData.detail || String(paymentErr))
                        : (typeof errorData === 'string' ? errorData : String(paymentErr));
                        
                    console.error('Payment initiation failed:', serverMessage);
                    trackPaymentLifecycle('failure', { step: 'initiation', error: serverMessage, provider: 'hubtel' });
                    setError(serverMessage || 'Payment gateway error. Please try again or use WhatsApp.');
                    setIsLoading(false);
                }
            } else {
                // FALLBACK: PAYSTACK
                const paystack = window.PaystackPop;
                if (!paystack) {
                    trackPaymentLifecycle('failure', { error_code: 'paystack_not_found', provider: 'paystack' });
                    throw new Error("Payment gateway not ready. Please try again or use WhatsApp.");
                }

                trackPaymentLifecycle('selection', { provider: 'paystack', amount: paymentAmount });

                const handler = paystack.setup({
                    key: publicKey,
                    email: user?.email || '',
                    amount: Math.round(paymentAmount * 100),
                    currency: 'GHS',
                    ref: `LI-${Date.now()}-${orderToPay?.order_number}`,
                    metadata: {
                        custom_fields: [
                            { display_name: "Order Number", variable_name: "order_number", value: orderToPay?.order_number || '' },
                            { display_name: "Payment Type", variable_name: "payment_type", value: paymentType }
                        ]
                    },
                    callback: (response: PaystackResponse) => {
                        trackPaymentLifecycle('authorization', { reference: response.reference, provider: 'paystack' });
                        handleVerification(response);
                    },
                    onClose: () => {
                        setIsLoading(false);
                        returnItemsToCart(orderToPay?.order_number || '');
                    }
                });
                handler.openIframe();

                async function handleVerification(response: PaystackResponse) {
                    try {
                        setIsLoading(true);
                        await paymentsAPI.verify({
                            reference: response.reference,
                            order_number: orderToPay?.order_number || '',
                            payment_type: paymentType,
                            amount: paymentAmount
                        });
                        
                        if (saveAddress) await fetchUser();
                        if (orderToPay) trackPurchase(orderToPay, response.reference);
                        trackPaymentLifecycle('success', { order_number: orderToPay?.order_number, provider: 'paystack' });
                        
                        markAssistantSessionConverted();
                        clearCart();
                        sessionStorage.removeItem('londons_checkout_delivery');
                        router.push(`/checkout/success?order_number=${orderToPay?.order_number}&method=paystack`);
                    } catch (verifyErr: unknown) {
                        const axiosErr = verifyErr as BackendError;
                        const errorData = axiosErr.response?.data;
                        const serverMessage = (typeof errorData === 'object' && errorData !== null)
                            ? (errorData.error || errorData.message || errorData.detail || String(verifyErr))
                            : (typeof errorData === 'string' ? errorData : String(verifyErr));
                            
                        console.error('Verification failed:', serverMessage);
                        trackPaymentLifecycle('failure', { step: 'verification', error: serverMessage, provider: 'paystack' });
                        setError('Payment check failed. Please message us on WhatsApp with your order number.');
                        setIsLoading(false);
                    }
                }
            }
        } catch (err: unknown) {
            const axiosErr = err as BackendError;
            console.error("Checkout Error:", axiosErr);
            let errorMessage = 'Error processing request';

            if (axiosErr.response?.data) {
                const errorData = axiosErr.response.data;
                
                // Handle standard error/message/detail fields with type safety
                if (typeof errorData === 'object' && errorData !== null) {
                    if (errorData.error || errorData.message || errorData.detail) {
                        errorMessage = errorData.error || errorData.message || errorData.detail || errorMessage;
                    } 
                    // Handle Django REST Framework field errors: { field_name: ["error message"] }
                    else {
                        const firstField = Object.keys(errorData)[0];
                        let firstError = errorData[firstField];
                        
                        // If the field itself is an object (e.g. ListField errors)
                        if (firstError && typeof firstError === 'object' && !Array.isArray(firstError)) {
                            const firstIndex = Object.keys(firstError)[0];
                            const indexError = Array.isArray(firstError[firstIndex]) ? firstError[firstIndex][0] : JSON.stringify(firstError[firstIndex]);
                            const itemLabel = !isNaN(Number(firstIndex)) ? `Item ${Number(firstIndex) + 1}` : firstIndex;
                            firstError = `${itemLabel}: ${indexError}`;
                        } else if (Array.isArray(firstError)) {
                            firstError = firstError[0];
                        } else {
                            firstError = String(firstError);
                        }
                        
                        if (firstField && firstError) {
                            const fieldName = firstField.charAt(0).toUpperCase() + firstField.slice(1).replace(/_/g, ' ');
                            errorMessage = `${fieldName}: ${firstError}`;
                        }
                    }
                } else if (typeof errorData === 'string') {
                    errorMessage = errorData;
                }
            } else if (err instanceof Error) {
                errorMessage = err.message;
            }
            
            setError(errorMessage);
            trackCheckoutError('submission_error', errorMessage);
            setIsLoading(false);
        }
    };
    
    // 1. Loading State: Only block if we truly don't have items to display and are waiting for data
    const hasItemsToDisplay = Boolean(buyNowSlug || (currentOrderData.items?.length || 0) > 0);
    if ((authLoading && !hasItemsToDisplay) || (cartLoading && !cart && !orderNumberParam && !hasItemsToDisplay)) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950">
                <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-9 w-9 border-2 border-emerald-700 border-t-transparent"></div>
                    <p className="text-[14px] text-slate-600 dark:text-slate-400">Loading checkout…</p>
                </div>
            </div>
        );
    }

    // 2. Empty State (Final Check)
    if (!checkoutOrder && !orderNumberParam && !searchParams.get('buyNow') && (currentOrderData.items?.length || 0) === 0) {
        return (
            <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center mb-6">
                    <ShoppingBag className="w-8 h-8 text-slate-500" strokeWidth={1.5} />
                </div>
                <h2 className="text-[22px] font-bold text-inherit mb-2">Nothing to check out yet</h2>
                <p className="text-[15px] text-slate-600 dark:text-slate-400 mb-6 max-w-xs">We couldn&apos;t find items for checkout. They may still be loading, or your session ended.</p>
                <div className="flex flex-col gap-3 w-full max-w-xs">
                    <button 
                        onClick={() => router.push('/products')}
                        className="w-full h-11 bg-slate-950 hover:bg-slate-800 text-white rounded-full text-[15px] font-medium cursor-pointer"
                    >
                        Continue shopping
                    </button>
                    <button 
                        onClick={() => fetchCart()}
                        className="w-full h-11 bg-white text-slate-950 border border-slate-400 rounded-full text-[15px] cursor-pointer"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white pt-4 pb-28 md:pt-8 md:pb-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto">
                <CheckoutHeader />

                <form ref={formRef} onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-4 lg:gap-6">
                    <div className="lg:col-span-8 space-y-3">
                        {orderNumberParam && <ResumeOrderNotice orderNumber={orderNumberParam} />}

                        <DeliveryDetails
                            orderNumberParam={orderNumberParam}
                            delivery={delivery}
                            setDelivery={setDelivery}
                            saveAddress={saveAddress}
                            setSaveAddress={setSaveAddress}
                            activeStep={activeStep}
                            setActiveStep={setActiveStep}
                        />

                        <PaymentMethodSelector
                            paymentType={paymentType}
                            setPaymentType={setPaymentType}
                            currentOrderData={currentOrderData}
                            customAmount={customAmount}
                            setCustomAmount={setCustomAmount}
                            selectedItemIds={selectedItemIds}
                            activeStep={activeStep}
                            orderNumberParam={orderNumberParam}
                            setActiveStep={(step: number) => {
                                if (step === 3 && activeStep === 2 && !hasTrackedPayment.current) {
                                    trackAddPaymentInfo(currentOrderData, paymentType);
                                    hasTrackedPayment.current = true;
                                }
                                setActiveStep(step);
                            }}
                        />

                        <ReviewItemsStep
                            activeStep={activeStep}
                            currentOrderData={currentOrderData}
                            selectedItemIds={selectedItemIds}
                            checkoutOrder={checkoutOrder}
                            orderNumberParam={orderNumberParam}
                            isLoading={isLoading}
                            onSubmit={() => handleSubmit()}
                        />
                    </div>

                    <div className="lg:col-span-4">
                        <div className="lg:sticky lg:top-24 space-y-4">
                            <OrderSummary
                                currentOrderData={currentOrderData}
                                selectedItemIds={selectedItemIds}
                                checkoutOrder={checkoutOrder}
                                orderNumberParam={orderNumberParam}
                                paymentAmount={paymentAmount}
                                onSubmit={handleSubmit}
                                isSubmitting={isLoading}
                                isMerging={isMerging}
                                activeStep={activeStep}
                            />

                            {error && (
                                <div role="alert" className="bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 px-4 py-3 rounded-xl border border-red-200 dark:border-red-900 flex flex-col gap-2">
                                    <div className="flex items-center gap-3">
                                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                        <p className="text-sm font-medium">{error}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                                                const registrations = await navigator.serviceWorker.getRegistrations();
                                                for (const registration of registrations) {
                                                    await registration.unregister();
                                                }
                                                if ('caches' in window) {
                                                    const cacheKeys = await caches.keys();
                                                    await Promise.all(cacheKeys.map(key => caches.delete(key)));
                                                }
                                                window.location.reload();
                                            }
                                        }}
                                        className="text-[13px] underline text-left cursor-pointer"
                                    >
                                        Still stuck? Refresh the page and try again
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </form>
            </div>

            {hubtelSession && (
                <HubtelOnsiteModal
                    isOpen={hubtelSession.isOpen}
                    checkoutUrl={hubtelSession.checkoutUrl}
                    orderNumber={hubtelSession.orderNumber}
                    clientReference={hubtelSession.clientReference}
                    amount={hubtelSession.amount}
                    onClose={() => {
                        const orderNum = hubtelSession.orderNumber;
                        const clientRef = hubtelSession.clientReference;
                        setHubtelSession(null);
                        returnItemsToCart(orderNum, clientRef);
                    }}
                    onSuccess={() => {
                        clearCart();
                        const orderNum = hubtelSession.orderNumber;
                        const clientRef = hubtelSession.clientReference;
                        setHubtelSession(null);
                        router.push(`/checkout/success?order_number=${orderNum}&method=hubtel&client_reference=${clientRef}`);
                    }}
                />
            )}
        </div>
    );
}

export default function CheckoutPageWrapper() {
    return (
        <Suspense fallback={<CheckoutSkeleton />}>
            <CheckoutPage />
        </Suspense>
    );
}
