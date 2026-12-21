'use client';

/**
 * Order history: one card per order with its date, total, status, items and
 * the actions that make sense for it (pay, track, move back to cart, cancel).
 */
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Package, Loader2 } from 'lucide-react';
import type { Order } from '@/types';
import { ordersAPI } from '@/lib/api';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';
import { useToast } from '@/components/Toast';
import { useCartStore } from '@/stores/cartStore';
import { PageTitle, useMyOrders, orderStatus, toneClass, num, outlineButton, darkButton, greenButton, linkClass } from './AccountUI';

const TABS = [
    { id: 'all', label: 'Orders' },
    { id: 'unpaid', label: 'Not yet paid' },
    { id: 'delivered', label: 'Delivered' },
    { id: 'cancelled', label: 'Cancelled' },
] as const;
type Tab = typeof TABS[number]['id'];

const isCancelled = (o: Order) => ['CANCELLED', 'FAILED', 'REFUNDED', 'ABANDONED'].includes(o.state);
const inTab = (o: Order, tab: Tab) => {
    if (tab === 'unpaid') return !isCancelled(o) && num(o.balance_due) > 0;
    if (tab === 'delivered') return o.state === 'DELIVERED';
    if (tab === 'cancelled') return isCancelled(o);
    return true;
};
const date = (d?: string) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

function OrderCard({ order, onCancel }: { order: Order; onCancel: (n: string) => void }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const fetchCart = useCartStore(s => s.fetchCart);
    const { showToast } = useToast();
    const [moving, setMoving] = useState(false);
    const status = orderStatus(order);
    const balance = num(order.balance_due);
    const paid = num(order.amount_paid);
    const unpaid = order.state === 'PENDING_PAYMENT' && paid === 0;
    const items = order.items ?? [];

    const moveToCart = async () => {
        setMoving(true);
        try {
            const { data } = await ordersAPI.restoreToCart(order.order_number);
            if (data.restored) {
                await fetchCart();
                queryClient.invalidateQueries({ queryKey: ['orders'] });
                showToast('Your items are back in your cart.', 'success');
                router.push('/cart');
                return;
            }
            showToast(data.paid ? 'This order has been paid.' : 'We could not check the payment right now. Please try again shortly.', 'info');
            queryClient.invalidateQueries({ queryKey: ['orders'] });
        } catch {
            showToast('Could not move the items. Please try again.', 'error');
        } finally {
            setMoving(false);
        }
    };

    return (
        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <header className="bg-slate-100 dark:bg-slate-800/60 px-4 sm:px-5 py-3 grid grid-cols-2 sm:flex sm:items-start gap-x-8 gap-y-2 text-[13px]">
                <div>
                    <p className="text-slate-600 dark:text-slate-400">Order placed</p>
                    <p className="text-slate-900 dark:text-white">{date(order.created_at)}</p>
                </div>
                <div>
                    <p className="text-slate-600 dark:text-slate-400">Total</p>
                    <p className="text-slate-900 dark:text-white">{formatPrice(order.total)}</p>
                </div>
                <div className="col-span-2 sm:col-span-1 sm:ml-auto sm:text-right">
                    <p className="text-slate-600 dark:text-slate-400">Order # {order.order_number}</p>
                    <Link href={`/orders/${order.order_number}`} className={linkClass}>View order details</Link>
                </div>
            </header>

            <div className="p-4 sm:p-5 flex flex-col md:flex-row gap-4 md:gap-6">
                <div className="flex-1 min-w-0">
                    <p className={`text-[17px] font-bold ${toneClass[status.tone]}`}>{status.label}</p>
                    {balance > 0 && !isCancelled(order) && (
                        <p className="text-[14px] text-slate-700 dark:text-slate-300">
                            {paid > 0 ? `${formatPrice(paid)} paid · ` : ''}{formatPrice(balance)} left to pay
                        </p>
                    )}
                    {order.delivery_window && order.delivery_window !== 'To be confirmed' && !isCancelled(order) && order.state !== 'DELIVERED' && (
                        <p className="text-[14px] text-slate-700 dark:text-slate-300">Estimated delivery: {order.delivery_window}</p>
                    )}

                    <ul className="mt-3 space-y-3">
                        {items.slice(0, 3).map(item => {
                            const img = item.product?.image;
                            const name = item.product ? cleanProductName(item.product) : item.product_name;
                            return (
                                <li key={item.id} className="flex gap-3">
                                    <Link href={item.product?.slug ? `/products/${item.product.slug}` : `/orders/${order.order_number}`} className="relative w-[72px] h-[72px] sm:w-20 sm:h-20 shrink-0 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800">
                                        {img ? <Image src={getImageUrl(img)} alt={name} fill sizes="80px" className="object-cover" /> : <Package className="w-6 h-6 m-auto mt-6 text-slate-300" aria-hidden />}
                                    </Link>
                                    <div className="min-w-0">
                                        <Link href={item.product?.slug ? `/products/${item.product.slug}` : `/orders/${order.order_number}`} className={`text-[15px] leading-snug line-clamp-2 ${linkClass}`}>{name}</Link>
                                        <p className="text-[13px] text-slate-600 dark:text-slate-400">
                                            {[item.selected_color, item.selected_size, `Qty ${item.quantity}`].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    {items.length > 3 && (
                        <Link href={`/orders/${order.order_number}`} className={`mt-2 inline-block text-[14px] ${linkClass}`}>
                            and {items.length - 3} more {items.length - 3 === 1 ? 'item' : 'items'}
                        </Link>
                    )}
                </div>

                <div className="md:w-56 shrink-0 flex flex-col gap-2">
                    {balance > 0 && !isCancelled(order) && (
                        <Link href={`/checkout?order=${order.order_number}`} className={greenButton}>{paid > 0 ? 'Pay the balance' : 'Pay now'}</Link>
                    )}
                    {!isCancelled(order) && (
                        <Link href={`/track?order=${order.order_number}`} className={darkButton}>Track package</Link>
                    )}
                    <Link href={`/orders/${order.order_number}`} className={outlineButton}>View order</Link>
                    {unpaid && (
                        <button type="button" onClick={moveToCart} disabled={moving} className={outlineButton}>
                            {moving ? <Loader2 className="w-4 h-4 animate-spin" aria-label="Moving" /> : 'Move items back to cart'}
                        </button>
                    )}
                    {unpaid && (
                        <button type="button" onClick={() => onCancel(order.order_number)} className={`h-9 text-[14px] ${linkClass}`}>
                            Cancel order
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}

export default function OrdersView() {
    const { orders, isLoading } = useMyOrders();
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [tab, setTab] = useState<Tab>('all');
    const [cancelling, setCancelling] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const shown = orders.filter(o => inTab(o, tab));

    const confirmCancel = async () => {
        if (!cancelling) return;
        setBusy(true);
        try {
            await ordersAPI.cancelOrder(cancelling);
            showToast('Order cancelled', 'success');
            setCancelling(null);
            queryClient.invalidateQueries({ queryKey: ['orders'] });
        } catch (error: unknown) {
            const err = error as { response?: { data?: { error?: string } } };
            showToast(err.response?.data?.error || 'Could not cancel the order', 'error');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="pb-16">
            <PageTitle title="Your orders" />

            <div role="tablist" aria-label="Filter orders" className="flex gap-5 border-b border-slate-200 dark:border-slate-800 mb-4 overflow-x-auto no-scrollbar">
                {TABS.map(t => {
                    const count = t.id === 'all' ? 0 : orders.filter(o => inTab(o, t.id)).length;
                    return (
                        <button
                            key={t.id}
                            role="tab"
                            aria-selected={tab === t.id}
                            onClick={() => setTab(t.id)}
                            className={`shrink-0 pb-2.5 -mb-px border-b-2 text-[15px] ${tab === t.id ? 'border-emerald-700 font-bold text-slate-900 dark:text-white' : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                        >
                            {t.label}{count > 0 ? ` (${count})` : ''}
                        </button>
                    );
                })}
            </div>

            {isLoading ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-emerald-700" aria-label="Loading orders" /></div>
            ) : shown.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-14 text-center">
                    <Package className="w-10 h-10 mx-auto text-slate-300" strokeWidth={1.5} aria-hidden />
                    <p className="mt-3 text-[17px] font-bold text-slate-900 dark:text-white">
                        {tab === 'all' ? 'You have no orders yet' : 'No orders here'}
                    </p>
                    {tab === 'all' && (
                        <Link href="/products" className={`${greenButton} mt-5`}>Start shopping</Link>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {shown.map(o => <OrderCard key={o.order_number} order={o} onCancel={setCancelling} />)}
                </div>
            )}

            {cancelling && (
                <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
                    <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                        <h2 id="cancel-title" className="text-[20px] font-bold text-slate-900 dark:text-white">Cancel this order?</h2>
                        <p className="mt-2 text-[15px] text-slate-700 dark:text-slate-300">
                            Order #{cancelling} will be cancelled. This can&apos;t be undone. To keep the items, use “Move items back to cart” instead.
                        </p>
                        <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                            <button type="button" onClick={() => setCancelling(null)} className={outlineButton}>Keep order</button>
                            <button type="button" onClick={confirmCancel} disabled={busy} className="h-10 px-5 rounded-full bg-red-700 hover:bg-red-800 text-white text-[14px] font-medium disabled:opacity-50">
                                {busy ? 'Cancelling…' : 'Cancel order'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
