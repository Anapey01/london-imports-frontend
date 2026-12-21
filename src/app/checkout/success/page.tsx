    'use client';

    import { Suspense, useEffect, useRef } from 'react';
    import { useSearchParams } from 'next/navigation';
    import Link from 'next/link';
    import OrderSuccess from '@/components/checkout/OrderSuccess';
    import { useAuthStore } from '@/stores/authStore';
    import { useCartStore } from '@/stores/cartStore';
    import { ordersAPI, paymentsAPI } from '@/lib/api';
    import { markAssistantSessionConverted } from '@/lib/assistant/assistant-analytics';

    function SuccessPageContent() {
        const searchParams = useSearchParams();
        const orderNumber = searchParams.get('order_number');
        const method = searchParams.get('method');
        const clientReference = searchParams.get('client_reference');
        const { user } = useAuthStore();
        const { clearLocalCart } = useCartStore();
        const hasNotified = useRef(false);
        const hasVerified = useRef(false);

        useEffect(() => {
            // Break out of iframe if success page is rendered inside an iframe
            try {
                if (typeof window !== 'undefined' && window.top && window.top !== window) {
                    window.top.location.href = window.location.href;
                }
            } catch {
                // Cross-origin iframe security prevents accessing window.top, ignore safely
            }
        }, []);

        useEffect(() => {
            // Trigger automatic backend confirmation/verification upon return
            if (orderNumber && !hasVerified.current) {
                hasVerified.current = true;
                markAssistantSessionConverted();
                clearLocalCart();
                sessionStorage.removeItem('londons_checkout_delivery');
                if (clientReference) {
                    paymentsAPI.hubtelVerify(clientReference).catch(() => {
                        // Fallback to order-level verification if client reference call errors
                        ordersAPI.verifyPayment(orderNumber).catch(() => {});
                    });
                } else {
                    ordersAPI.verifyPayment(orderNumber).catch(() => {});
                }
            }
        }, [orderNumber, clientReference]);

        useEffect(() => {
            // Trigger Email Notification only once
            if (orderNumber && !hasNotified.current) {
                hasNotified.current = true;
                
                // Call our local API route to send the email via Resend
                fetch('/api/notify-order', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        orderNumber,
                        customerEmail: user?.email,
                        method
                    })
                }).catch(err => console.error('Failed to trigger notification:', err));
            }
        }, [orderNumber, user?.email, method]);

        if (!orderNumber) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
                    <div className="text-center space-y-3">
                        <h1 className="text-2xl font-bold text-inherit">We couldn&apos;t find this order</h1>
                        <p className="text-[15px] text-slate-600 dark:text-slate-400">Your orders are all in one place.</p>
                        <Link href="/orders" className="inline-flex h-11 px-6 items-center justify-center rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-semibold">View my orders</Link>
                    </div>
                </div>
            );
        }

        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-4 pb-28 md:pt-8 md:pb-16">
                <OrderSuccess orderNumber={orderNumber} method={method || undefined} />
            </div>
        );
    }

    export default function CheckoutSuccessPage() {
        return (
            <Suspense fallback={
                <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
                    <div className="w-10 h-10 border-4 border-slate-200 border-t-emerald-700 rounded-full animate-spin" role="status" aria-label="Loading" />
                </div>
            }>
                <SuccessPageContent />
            </Suspense>
        );
    }
