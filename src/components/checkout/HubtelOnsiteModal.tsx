'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ExternalLink, Lock } from 'lucide-react';
import { formatPrice } from '@/lib/format';
import { paymentsAPI } from '@/lib/api';

interface HubtelOnsiteModalProps {
    isOpen: boolean;
    checkoutUrl: string;
    orderNumber: string;
    clientReference: string;
    amount: number;
    onClose: () => void;
    onSuccess: () => void;
}

export default function HubtelOnsiteModal({
    isOpen,
    checkoutUrl,
    orderNumber,
    clientReference,
    amount,
    onClose,
    onSuccess,
}: HubtelOnsiteModalProps) {
    const [mounted, setMounted] = useState(false);
    const [iframeLoading, setIframeLoading] = useState(true);
    const [confirmClose, setConfirmClose] = useState(false);

    // Client-side mount check for React portal
    useEffect(() => {
        setMounted(true);
    }, []);

    // Prevent background page scrolling when modal is active
    useEffect(() => {
        if (!isOpen) return;

        const originalOverflow = document.body.style.overflow;
        const originalHtmlOverflow = document.documentElement.style.overflow;
        const originalTouchAction = document.body.style.touchAction;

        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
        document.body.style.touchAction = 'none';

        return () => {
            document.body.style.overflow = originalOverflow;
            document.documentElement.style.overflow = originalHtmlOverflow;
            document.body.style.touchAction = originalTouchAction;
        };
    }, [isOpen]);

    // Fast loading fallback: Hubtel checkout pages can delay iframe `load` event for up to 2 minutes
    // due to heavy third-party tracking scripts. Dismiss spinner after 2s so user can pay immediately.
    useEffect(() => {
        if (!isOpen) return;
        setIframeLoading(true);
        setConfirmClose(false);

        const safetyTimer = setTimeout(() => {
            setIframeLoading(false);
        }, 2000);

        return () => clearTimeout(safetyTimer);
    }, [isOpen, checkoutUrl]);

    // Sequential Status Poller: avoids overwhelming the backend or Hubtel with overlapping requests
    useEffect(() => {
        if (!isOpen || !clientReference) return;
        let isMounted = true;
        let timeoutId: NodeJS.Timeout;

        const checkPaymentStatus = async () => {
            if (!isMounted) return;
            try {
                const res = await paymentsAPI.hubtelVerify(clientReference);
                if (!isMounted) return;
                if (res.data && res.data.success) {
                    onSuccess();
                    return;
                }
            } catch {
                // Ignore transient network errors during polling
            }

            if (isMounted) {
                // Poll every 4 seconds after previous request finishes
                timeoutId = setTimeout(checkPaymentStatus, 4000);
            }
        };

        timeoutId = setTimeout(checkPaymentStatus, 3500);

        return () => {
            isMounted = false;
            clearTimeout(timeoutId);
        };
    }, [isOpen, clientReference, onSuccess]);

    // Cross-origin / iframe message listener in case Hubtel posts a message
    useEffect(() => {
        if (!isOpen) return;

        const handleMessage = (event: MessageEvent) => {
            if (typeof event.data === 'string') {
                const lower = event.data.toLowerCase();
                if (lower.includes('success') || lower.includes('paid') || lower.includes('approved')) {
                    onSuccess();
                }
            } else if (typeof event.data === 'object' && event.data !== null) {
                const status = (event.data.status || event.data.event || '').toLowerCase();
                if (status === 'success' || status === 'paid' || status === 'completed') {
                    onSuccess();
                }
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [isOpen, onSuccess]);

    if (!isOpen || !mounted) return null;

    const handleCloseClick = () => {
        if (confirmClose) {
            onClose();
        } else {
            setConfirmClose(true);
        }
    };

    const modalContent = (
        <div
            className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center bg-slate-950/70 sm:p-6 w-screen h-[100dvh] overflow-hidden overscroll-none animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-label="Pay for your order"
        >
            <div className="relative w-full h-full sm:h-[90vh] sm:max-h-[820px] sm:max-w-lg bg-white dark:bg-slate-950 sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                {/* Header: who is paid, how much, and a way out */}
                <header className="flex items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
                    <div className="flex-1 min-w-0">
                        <p className="text-[13px] text-slate-600 dark:text-slate-400 truncate">Order #{orderNumber}</p>
                        <p className="text-[20px] font-bold leading-tight text-slate-900 dark:text-white">{formatPrice(amount)}</p>
                    </div>
                    <a
                        href={checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 inline-flex items-center gap-1.5 rounded-full text-[13px] text-sky-800 dark:text-sky-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <ExternalLink className="w-4 h-4" /> <span className="hidden sm:inline">Open in new tab</span>
                    </a>
                    <button
                        type="button"
                        onClick={handleCloseClick}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                        aria-label="Close payment"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </header>

                {/* Hubtel's own payment page */}
                <div className="relative flex-1 w-full bg-white overflow-hidden">
                    {iframeLoading && (
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-white px-6 text-center">
                            <div className="w-10 h-10 rounded-full border-[3px] border-emerald-100 border-t-emerald-700 animate-spin" />
                            <div>
                                <p className="text-[16px] font-bold text-slate-900">Opening secure payment</p>
                                <p className="mt-1 text-[14px] text-slate-600">MTN MoMo, Telecel Cash, AT Money or card</p>
                            </div>
                        </div>
                    )}

                    <iframe
                        src={checkoutUrl}
                        className="w-full h-full border-0"
                        title="Hubtel payment"
                        onLoad={() => setIframeLoading(false)}
                        allow="payment *; camera *; microphone *"
                    />

                    {/* Leave without paying? */}
                    {confirmClose && (
                        <div className="absolute inset-0 z-20 flex items-end sm:items-center justify-center bg-slate-950/50 p-4 animate-in fade-in duration-150">
                            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl">
                                <p className="text-[18px] font-bold text-slate-900 dark:text-white">Stop paying?</p>
                                <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">If you already approved the payment on your phone, wait a moment so we can confirm it. Your items stay saved either way.</p>
                                <div className="mt-4 flex flex-col gap-2">
                                    <button type="button" onClick={() => setConfirmClose(false)} className="h-11 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-medium cursor-pointer">Keep paying</button>
                                    <button type="button" onClick={onClose} className="h-11 rounded-full border border-slate-400 dark:border-slate-600 text-slate-900 dark:text-white text-[15px] cursor-pointer">Leave payment</button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <footer className="flex items-center gap-2 px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 shrink-0 text-[12px] text-slate-600 dark:text-slate-400 safe-area-bottom">
                    <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span className="flex-1">Payment handled securely by Hubtel. Keep this open until it finishes.</span>
                </footer>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}
