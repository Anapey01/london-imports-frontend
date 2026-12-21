'use client';

/**
 * The page people land on after checkout: a clear "order placed" message,
 * what they bought, where it goes, what they paid, and what to do next.
 */
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, MapPin, MessageCircle, Loader2 } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { ordersAPI } from '@/lib/api';
import { getImageUrl } from '@/lib/image';
import { formatPrice } from '@/lib/format';

const OrderRecommendations = dynamic(() => import('./OrderRecommendations'), { ssr: false });

interface OrderSuccessProps {
    orderNumber: string;
    method?: string;
}

interface OrderItem {
    id: string;
    product_name: string;
    selected_size?: string;
    selected_color?: string;
    quantity?: number;
    total_price?: string | number;
    product?: { image?: string; primary_image?: string; slug?: string };
}

interface Order {
    order_number?: string;
    items: OrderItem[];
    total?: string | number;
    delivery_fee?: string | number;
    amount_paid: string | number;
    balance_due: string | number;
    delivery_address?: string;
    delivery_city?: string;
    delivery_region?: string;
    delivery_window?: string;
}

const num = (v: string | number | undefined) => Number(v) || 0;

export default function OrderSuccess({ orderNumber, method }: OrderSuccessProps) {
    const [order, setOrder] = useState<Order | null>(null);
    const [checks, setChecks] = useState(0);
    const queryClient = useQueryClient();
    const isWhatsApp = method === 'whatsapp';

    useEffect(() => {
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        queryClient.invalidateQueries({ queryKey: ['order', orderNumber] });
    }, [orderNumber, queryClient]);

    // The payment is confirmed in the background, so look again a few times
    // until the paid amount shows up.
    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const res = await ordersAPI.detail(orderNumber);
                if (!cancelled) setOrder(res.data);
            } catch (err) {
                console.error('Failed to fetch order details for success view:', err);
            }
        }, checks === 0 ? 0 : 3000);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [orderNumber, checks]);

    const paid = num(order?.amount_paid);
    const confirming = !!order && !isWhatsApp && paid === 0 && checks < 5;
    useEffect(() => {
        if (confirming) setChecks(c => c + 1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [order]);

    const balance = num(order?.balance_due);
    const total = num(order?.total) || paid + balance;
    const items = order?.items ?? [];
    const address = [order?.delivery_address, order?.delivery_city, order?.delivery_region].filter(Boolean).join(', ');
    const deliveryWindow = order?.delivery_window && order.delivery_window !== 'To be confirmed' ? order.delivery_window : null;
    const whatsappHref = `https://wa.me/${siteConfig.concierge}?text=${encodeURIComponent(
        isWhatsApp
            ? `Hello London's Imports, I'd like to pay for order #${orderNumber} with Mobile Money.`
            : `Hello London's Imports, I just placed order #${orderNumber}. Could you please confirm?`,
    )}`;

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4 lg:space-y-6">
            {/* Banner */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                    {isWhatsApp
                        ? <Clock className="w-7 h-7 shrink-0 text-emerald-700" aria-hidden />
                        : <CheckCircle2 className="w-7 h-7 shrink-0 text-emerald-700" aria-hidden />}
                    <div className="min-w-0">
                        <h1 className="text-[22px] sm:text-[26px] font-bold leading-tight text-emerald-800 dark:text-emerald-400">
                            {isWhatsApp ? 'Order reserved. Finish paying on WhatsApp.' : 'Order placed, thank you!'}
                        </h1>
                        <p className="mt-1 text-[15px] text-slate-700 dark:text-slate-300">
                            Order number <span className="font-bold text-slate-900 dark:text-white">#{orderNumber}</span>
                            {' · '}Keep it to track your order.
                        </p>
                        {isWhatsApp && (
                            <p className="mt-1 text-[15px] text-slate-700 dark:text-slate-300">
                                Send us a message and we&apos;ll share the Mobile Money details for your order.
                            </p>
                        )}
                        {address && (
                            <p className="mt-3 flex items-start gap-1.5 text-[15px] text-slate-700 dark:text-slate-300">
                                <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
                                <span>Delivering to <span className="font-semibold text-slate-900 dark:text-white">{address}</span></span>
                            </p>
                        )}
                        {deliveryWindow && (
                            <p className="mt-1 text-[15px] text-slate-700 dark:text-slate-300">
                                Estimated delivery: <span className="font-bold text-emerald-800 dark:text-emerald-400">{deliveryWindow}</span>
                            </p>
                        )}
                    </div>
                </div>
            </section>

            <div className="grid gap-4 lg:gap-6 lg:grid-cols-12 items-start">
                {/* Items */}
                <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
                    <h2 className="text-[18px] font-bold text-slate-900 dark:text-white">
                        {items.length ? `Your items (${items.length})` : 'Your items'}
                    </h2>
                    {!order ? (
                        <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-emerald-700" aria-label="Loading" /></div>
                    ) : (
                        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                            {items.map(item => {
                                const img = item.product?.primary_image || item.product?.image;
                                const details = [item.selected_color, item.selected_size, `Qty ${item.quantity ?? 1}`].filter(Boolean).join(' · ');
                                const name = (
                                    <span className="text-[15px] font-medium text-slate-900 dark:text-white line-clamp-2">{item.product_name}</span>
                                );
                                return (
                                    <li key={item.id} className="flex gap-4 py-3">
                                        <div className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800">
                                            {img && <Image src={getImageUrl(img)} alt={item.product_name} fill sizes="80px" className="object-cover" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            {item.product?.slug
                                                ? <Link href={`/products/${item.product.slug}`} className="hover:underline">{name}</Link>
                                                : name}
                                            <p className="mt-0.5 text-[13px] text-slate-600 dark:text-slate-400">{details}</p>
                                        </div>
                                        {item.total_price != null && (
                                            <p className="text-[15px] font-bold text-slate-900 dark:text-white whitespace-nowrap">{formatPrice(item.total_price)}</p>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                {/* Payment + next steps */}
                <aside className="order-first lg:order-none lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 lg:sticky lg:top-28">
                    <h2 className="text-[18px] font-bold text-slate-900 dark:text-white">Payment</h2>
                    {order ? (
                        <dl className="mt-3 space-y-2 text-[15px]">
                            <div className="flex justify-between"><dt className="text-slate-600 dark:text-slate-400">Order total</dt><dd className="font-semibold text-slate-900 dark:text-white">{formatPrice(total)}</dd></div>
                            <div className="flex justify-between"><dt className="text-slate-600 dark:text-slate-400">Paid</dt><dd className="font-semibold text-emerald-800 dark:text-emerald-400">{formatPrice(paid)}</dd></div>
                            {balance > 0 && (
                                <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-2"><dt className="font-bold text-slate-900 dark:text-white">Balance due</dt><dd className="font-bold text-slate-900 dark:text-white">{formatPrice(balance)}</dd></div>
                            )}
                        </dl>
                    ) : (
                        <div className="py-4 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-emerald-700" aria-label="Loading" /></div>
                    )}
                    {confirming && (
                        <p className="mt-3 flex items-center gap-2 text-[13px] text-slate-600 dark:text-slate-400" role="status">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden /> Confirming your payment…
                        </p>
                    )}
                    {balance > 0 && !isWhatsApp && paid > 0 && (
                        <p className="mt-3 text-[13px] text-slate-600 dark:text-slate-400">You can pay the balance from My orders.</p>
                    )}

                    <div className="mt-5 space-y-2">
                        {isWhatsApp ? (
                            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-semibold">
                                <MessageCircle className="w-4 h-4" aria-hidden /> Pay on WhatsApp
                            </a>
                        ) : (
                            <Link href={`/track?order=${orderNumber}`} className="flex h-11 items-center justify-center rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-semibold">
                                Track your order
                            </Link>
                        )}
                        <Link href="/orders" className="flex h-11 items-center justify-center rounded-full bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-[15px] font-semibold">
                            View my orders
                        </Link>
                        <Link href="/products" className="flex h-11 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-[15px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
                            Continue shopping
                        </Link>
                    </div>

                    {!isWhatsApp && (
                        <p className="mt-4 text-[13px] text-slate-600 dark:text-slate-400">
                            Questions about this order?{' '}
                            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-800 dark:text-sky-400 hover:underline">WhatsApp us</a>
                        </p>
                    )}
                </aside>
            </div>

            {order && <OrderRecommendations orderItems={order.items} />}
        </div>
    );
}
