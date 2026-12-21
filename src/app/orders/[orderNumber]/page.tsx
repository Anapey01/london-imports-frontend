/**
 * London's Imports - Order Detail Page (The Sourcing Manifest)
 * Refined 'Lux Sans' Redesign: Minimalist layout with wide-tracked sans-serif authority.
 */
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCartStore } from '@/stores/cartStore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import NextImage from 'next/image';
import { useToast } from '@/components/Toast';
import { ordersAPI } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { getImageUrl } from '@/lib/image';
import { Order, OrderItem } from '@/types';
import ShipmentTracker from '@/components/order/ShipmentTracker';
import { siteConfig } from '@/config/site';
import { ArrowLeft, Package, Receipt, Truck, ShieldCheck, FileText } from 'lucide-react';

export default function OrderDetailPage() {
    const { showToast } = useToast();
    const params = useParams();
    const orderNumber = params.orderNumber as string;
    const { isAuthenticated } = useAuthStore();
    const queryClient = useQueryClient();
    const [isVerifying, setIsVerifying] = useState(false);
    const [hasCheckedAuto, setHasCheckedAuto] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const router = useRouter();
    const fetchCart = useCartStore(s => s.fetchCart);

    const { data, isLoading, error } = useQuery({
        queryKey: ['order', orderNumber],
        queryFn: () => ordersAPI.detail(orderNumber),
        enabled: isAuthenticated && !!orderNumber,
    });

    const order: Order | undefined = data?.data;

    const handleVerifyPayment = async () => {
        if (!orderNumber) return;
        
        setIsVerifying(true);
        showToast('Verifying payment...', 'processing');
        
        try {
            const response = await ordersAPI.verifyPayment(orderNumber);
            showToast(response.data.message || 'Payment verified!', 'success');
            queryClient.invalidateQueries({ queryKey: ['order', orderNumber] });
        } catch (err: unknown) {
            const errorMessage = (err as any).response?.data?.error || 'Verification failed. Please try again.';
            showToast(errorMessage, 'error');
        } finally {
            setIsVerifying(false);
        }
    };

    const handleRestoreToCart = async () => {
        setIsRestoring(true);
        try {
            const { data } = await ordersAPI.restoreToCart(orderNumber);
            if (data.restored) {
                await fetchCart();
                queryClient.invalidateQueries({ queryKey: ['orders'] });
                showToast('Your items are back in your cart.', 'success');
                router.push('/cart');
                return;
            }
            showToast(data.paid ? 'This order has been paid.' : 'We could not check the payment right now. Please try again shortly.', 'info');
            queryClient.invalidateQueries({ queryKey: ['order', orderNumber] });
        } catch {
            showToast('Could not move the items. Please try again.', 'error');
        } finally {
            setIsRestoring(false);
        }
    };

    // Institutional Robustness: Auto-Verification on Load
    useEffect(() => {
        if (order && order.state === 'PENDING_PAYMENT' && !hasCheckedAuto && !isVerifying) {
            setHasCheckedAuto(true);
            ordersAPI.verifyPayment(orderNumber)
                .then(() => {
                    queryClient.invalidateQueries({ queryKey: ['order', orderNumber] });
                })
                .catch(() => {
                    // Fail silently for background checks
                });
        }
    }, [order, orderNumber, hasCheckedAuto, isVerifying, queryClient]);

    if (isLoading) {
        return (
            <div className="max-w-5xl mx-auto px-6 py-32 animate-pulse">
                <div className="h-4 bg-slate-100 rounded w-24 mb-8"></div>
                <div className="h-12 bg-slate-100 rounded w-1/2 mb-12"></div>
                <div className="grid lg:grid-cols-12 gap-12">
                    <div className="lg:col-span-8 space-y-8">
                        <div className="h-64 bg-slate-50 rounded-3xl"></div>
                        <div className="h-96 bg-slate-50 rounded-3xl"></div>
                    </div>
                    <div className="lg:col-span-4 h-96 bg-slate-50 rounded-3xl"></div>
                </div>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
                <h1 className="text-3xl font-black text-slate-900 mb-6 tracking-tighter uppercase">Order Not Found.</h1>
                <p className="text-slate-500 mb-8 max-w-xs uppercase text-[10px] tracking-widest font-bold">We couldn't find this order in your account.</p>
                <Link href="/orders" className="text-[11px] font-black uppercase tracking-widest text-emerald-700 border-b border-emerald-700 pb-1">Return to Orders</Link>
            </div>
        );
    }

    const balanceDue = parseFloat(order.balance_due?.toString() || '0');
    const isPendingPayment = order.state === 'PENDING_PAYMENT' || balanceDue > 0;
    const isFullyPaid = balanceDue <= 0.001 && order.state !== 'PENDING_PAYMENT';
    const statusStyles = isFullyPaid 
        ? { bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-400' }
        : { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-400' };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-20 pb-32">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
                
                {/* Back Link - Minimal */}
                <Link 
                    href="/orders" 
                    className="inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors mb-8"
                >
                    <ArrowLeft size={12} />
                    Back to Orders
                </Link>

                {/* Compact Header */}
                <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                    <div className="space-y-1">
                        <div className="flex items-center gap-3">
                            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white uppercase">
                                Order Details
                            </h1>
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-[0.1em] ${statusStyles.bg} ${statusStyles.text} shadow-sm`}>
                                {order.state_display || (balanceDue > 0 ? (Number(order.amount_paid || 0) > 0 ? 'Partially Paid' : 'Pending Payment') : order.state)}
                            </span>
                        </div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">
                            Reference: <span className="text-slate-900 dark:text-white">#{order.order_number}</span> • Placed {new Date(order.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    
                    <div className="flex flex-col xs:flex-row gap-3 print:hidden w-full sm:w-auto">
                        <Link 
                            href={`/orders/${order.order_number}/invoice`}
                            className="flex-1 sm:flex-initial px-6 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-900 text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2"
                        >
                            <FileText size={14} />
                            {isPendingPayment ? 'Provisional Invoice' : 'Official Invoice'}
                        </Link>
                        <Link 
                            href={`/track?order=${order.order_number}`}
                            className="flex-1 sm:flex-initial px-6 py-2.5 rounded-lg bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[10px] font-black uppercase tracking-widest hover:opacity-90 transition-all shadow-sm flex items-center justify-center gap-2"
                        >
                            <Truck size={14} />
                            Track Order
                        </Link>
                    </div>
                </header>

                <div className="grid lg:grid-cols-12 gap-8 items-start">
                    
                    {/* LEFT COLUMN: Products & Tracking */}
                    <div className="lg:col-span-8 space-y-8">
                        
                        {/* Compact Tracker */}
                        {!['CANCELLED', 'REFUNDED', 'PENDING_PAYMENT'].includes(order.state) && (
                            <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-900 dark:text-white mb-8 flex items-center gap-2">
                                    <Truck size={14} className="text-emerald-700 dark:text-emerald-500" />
                                    Shipment Journey
                                </h3>
                                <ShipmentTracker 
                                    currentState={order.state} 
                                    timelineEvents={order.timeline_events}
                                />
                            </section>
                        )}

                        {/* Compact Product Rows */}
                        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                            <div className="px-6 sm:p-8 py-6 border-b border-slate-100 dark:border-slate-800">
                                <h3 className="text-[10px] font-semibold uppercase tracking-widest text-slate-900 dark:text-white flex items-center gap-2">
                                    <Package size={14} className="text-slate-500" />
                                    Items In Shipment
                                </h3>
                            </div>
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {order.items?.map((item: OrderItem) => (
                                    <div key={item.id} className="p-6 sm:p-8 flex items-center gap-6 group">
                                        <div className="w-16 h-20 sm:w-20 sm:h-24 relative rounded-lg border border-slate-100 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 flex-shrink-0">
                                            {item.product?.image ? (
                                                <NextImage
                                                    src={getImageUrl(item.product.image)}
                                                    alt={item.product_name}
                                                    fill
                                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                    <Package size={24} />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white uppercase tracking-tight line-clamp-1 mb-1">
                                                {item.product_name}
                                            </h4>
                                            <div className="flex flex-wrap items-center gap-4 text-[9px] font-medium text-slate-500 uppercase tracking-widest">
                                                <span>Qty: <span className="text-slate-900 dark:text-white">{item.quantity}</span></span>
                                                {item.selected_size && (
                                                    <>
                                                        <span className="w-1 h-1 rounded-full bg-slate-200" />
                                                        <span>Size: <span className="text-slate-900 dark:text-white">{item.selected_size}</span></span>
                                                    </>
                                                )}
                                                <span className="w-1 h-1 rounded-full bg-slate-200" />
                                                <span>Rate: GHS {Number(item.unit_price).toLocaleString()}</span>
                                            </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="text-sm sm:text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                                                GHS {Number(item.total_price).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                        
                        {/* Compact Delivery & Support */}
                        <div className="grid md:grid-cols-2 gap-8 py-8 px-6 sm:px-8 border-t border-border-standard">
                            <div>
                                <h4 className="text-[9px] font-black uppercase tracking-widest text-content-secondary opacity-50 mb-4">Delivery Destination</h4>
                                <div className="space-y-1">
                                    <p className="text-sm font-black text-content-primary uppercase leading-tight">
                                        {order.delivery_address}
                                    </p>
                                    <p className="text-[10px] text-content-secondary font-bold uppercase tracking-widest">
                                        {order.delivery_city}, {order.delivery_region}
                                    </p>
                                </div>
                            </div>
                            <div>
                                <h4 className="text-[9px] font-black uppercase tracking-widest text-content-secondary opacity-50 mb-4">Customer Support</h4>
                                <p className="text-[10px] text-content-secondary font-medium leading-relaxed mb-4">
                                    Need help? Chat with our customer support team anytime for order and shipping updates.
                                </p>
                                <a 
                                    href={`https://wa.me/${siteConfig.concierge}?text=${encodeURIComponent(`Hi London's Imports! Order Help: #${order.order_number}`)}`} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-brand-emerald group"
                                >
                                    Message Support <ArrowLeft size={12} className="rotate-180 group-hover:translate-x-1 transition-transform" />
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Financial Summary (4 Cols) */}
                    <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
                        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-border-standard shadow-sm">
                            <h3 className="text-[10px] font-semibold uppercase tracking-widest text-content-primary mb-8 flex items-center gap-2">
                                <Receipt size={14} className="text-slate-500" />
                                Payment Summary
                            </h3>

                            <div className="space-y-4">
                                <div className="flex justify-between items-baseline">
                                    <span className="text-[9px] font-medium uppercase text-content-secondary opacity-70 tracking-widest">Subtotal</span>
                                    <span className="text-sm font-medium text-content-primary tabular-nums">GHS {Number(order.subtotal).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between items-baseline">
                                    <span className="text-[9px] font-medium uppercase text-content-secondary opacity-70 tracking-widest">Shipping</span>
                                    <span className="text-sm font-medium text-content-primary tabular-nums">GHS {Number(order.delivery_fee).toLocaleString()}</span>
                                </div>
                                
                                <div className="pt-6 border-t border-border-standard">
                                    <div className="flex justify-between items-end mb-6">
                                        <div>
                                            <span className="text-[9px] font-semibold uppercase text-content-secondary tracking-widest block">Total Order Amount</span>
                                            {order.original_total && Number(order.original_total) !== Number(order.total) && (
                                                <span className="text-[9px] text-slate-400 line-through">
                                                    Orig: GHS {Number(order.original_total).toLocaleString()}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-2xl font-semibold text-content-primary tracking-tight tabular-nums leading-none">
                                            GHS {Number(order.total).toLocaleString()}
                                        </span>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center px-4 py-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/50">
                                            <span className="text-[8px] font-semibold uppercase text-emerald-700 dark:text-emerald-400 tracking-widest">Amount Paid</span>
                                            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-100 uppercase">GHS {Number(order.amount_paid).toLocaleString()}</span>
                                        </div>

                                        {balanceDue > 0 && (
                                            <div className="flex justify-between items-center px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-border-standard">
                                                <span className="text-[8px] font-semibold uppercase text-amber-600 tracking-widest">Amount Left to Pay</span>
                                                <span className="text-sm font-semibold text-amber-700 uppercase">GHS {Number(balanceDue).toLocaleString()}</span>
                                            </div>
                                        )}
                                    </div>

                                    {isPendingPayment && order.state !== 'CANCELLED' && (
                                        <div className="mt-6 space-y-3">
                                            <Link
                                                href={`/checkout?order=${order.order_number}`}
                                                className="block w-full py-4 bg-slate-950 text-white rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-800 transition-all text-center shadow-lg"
                                            >
                                                Pay Balance
                                            </Link>
                                            <button
                                                onClick={handleVerifyPayment}
                                                disabled={isVerifying}
                                                className="w-full text-[8px] font-black uppercase tracking-widest text-content-secondary hover:text-brand-emerald transition-colors py-2 flex items-center justify-center gap-2 opacity-60"
                                            >
                                                <ShieldCheck size={12} />
                                                {isVerifying ? 'Verifying...' : 'Check Payment Again'}
                                            </button>
                                            {order.state === 'PENDING_PAYMENT' && Number(order.amount_paid || 0) === 0 && (
                                                <button
                                                    onClick={handleRestoreToCart}
                                                    disabled={isRestoring}
                                                    className="w-full h-11 rounded-full border border-slate-300 dark:border-slate-700 text-[14px] font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
                                                >
                                                    {isRestoring ? 'Moving…' : 'Move items back to cart'}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>

                        <p className="text-[8px] text-content-secondary leading-relaxed uppercase tracking-[0.2em] opacity-40 px-2">
                            London's Imports 2026. Safe and secure.
                        </p>
                    </aside>
                </div>
            </div>
            
            {/* Print Manifest Styling */}
            <style jsx global>{`
                @media print {
                    nav, footer, .print\\:hidden, button, a[href^="/orders"] {
                        display: none !important;
                    }
                    body {
                        background: white !important;
                        padding: 0 !important;
                    }
                    .max-w-5xl {
                        max-width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    .shadow-sm, .shadow-lg {
                        shadow: none !important;
                        border: 1px solid #eee !important;
                    }
                    header {
                        border: none !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-bottom: 2rem !important;
                    }
                    section {
                        break-inside: avoid;
                    }
                }
            `}</style>
        </div>
    );
}
