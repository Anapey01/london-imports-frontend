'use client';

/**
 * Payments: what is still to pay, what has been paid, and how you can pay.
 * Payments go through Hubtel at checkout, so no card or Mobile Money details are stored here.
 */
import Link from 'next/link';
import { Loader2, Smartphone, CreditCard, MessageCircle, Lock } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { formatPrice } from '@/lib/format';
import { PageTitle, Card, useMyOrders, num, greenButton, linkClass } from './AccountUI';

const date = (d?: string) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const cancelled = ['CANCELLED', 'FAILED', 'REFUNDED', 'ABANDONED'];

export default function WalletView() {
    const { orders, isLoading } = useMyOrders();
    const toPay = orders.filter(o => !cancelled.includes(o.state) && num(o.balance_due) > 0);
    const paid = orders.filter(o => num(o.amount_paid) > 0);
    const totalOwed = toPay.reduce((s, o) => s + num(o.balance_due), 0);

    return (
        <div className="pb-16 max-w-3xl space-y-4">
            <PageTitle title="Payments" />

            <Card title="Left to pay">
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-700" aria-label="Loading" />
                ) : toPay.length === 0 ? (
                    <p className="text-[15px] text-slate-700 dark:text-slate-300">You&apos;re all paid up.</p>
                ) : (
                    <>
                        <p className="text-[15px] text-slate-700 dark:text-slate-300">
                            <span className="text-[22px] font-bold text-slate-900 dark:text-white">{formatPrice(totalOwed)}</span> across {toPay.length} {toPay.length === 1 ? 'order' : 'orders'}
                        </p>
                        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                            {toPay.map(o => (
                                <li key={o.order_number} className="py-3 flex items-center gap-3">
                                    <div className="flex-1 min-w-0 text-[15px]">
                                        <Link href={`/orders/${o.order_number}`} className={linkClass}>Order #{o.order_number}</Link>
                                        <p className="text-[13px] text-slate-600 dark:text-slate-400">
                                            {date(o.created_at)} · {num(o.amount_paid) > 0 ? `${formatPrice(o.amount_paid || 0)} paid of ${formatPrice(o.total)}` : `Total ${formatPrice(o.total)}`}
                                        </p>
                                    </div>
                                    <p className="text-[15px] font-bold text-slate-900 dark:text-white whitespace-nowrap">{formatPrice(o.balance_due || 0)}</p>
                                    <Link href={`/checkout?order=${o.order_number}`} className={greenButton}>Pay</Link>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </Card>

            <Card title="Payment history">
                {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-700" aria-label="Loading" />
                ) : paid.length === 0 ? (
                    <p className="text-[15px] text-slate-700 dark:text-slate-300">No payments yet.</p>
                ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {paid.map(o => (
                            <li key={o.order_number} className="py-3 flex items-center justify-between gap-3 text-[15px]">
                                <div className="min-w-0">
                                    <Link href={`/orders/${o.order_number}`} className={linkClass}>Order #{o.order_number}</Link>
                                    <p className="text-[13px] text-slate-600 dark:text-slate-400">{date(o.paid_at || o.created_at)}</p>
                                </div>
                                <p className="font-bold text-emerald-800 dark:text-emerald-400 whitespace-nowrap">{formatPrice(o.amount_paid || 0)}</p>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>

            <Card title="Ways to pay">
                <ul className="space-y-3 text-[15px] text-slate-800 dark:text-slate-200">
                    <li className="flex gap-3"><Smartphone className="w-5 h-5 shrink-0 text-emerald-700" aria-hidden /><span><b>Mobile Money</b>: MTN MoMo, Telecel Cash or AT Money, at checkout.</span></li>
                    <li className="flex gap-3"><CreditCard className="w-5 h-5 shrink-0 text-emerald-700" aria-hidden /><span><b>Card</b>: Visa or Mastercard, at checkout.</span></li>
                    <li className="flex gap-3"><MessageCircle className="w-5 h-5 shrink-0 text-emerald-700" aria-hidden /><span><b>On WhatsApp</b>: choose it at checkout, or <a href={`https://wa.me/${siteConfig.concierge}`} target="_blank" rel="noopener noreferrer" className={linkClass}>message us</a>.</span></li>
                </ul>
                <p className="mt-4 flex items-center gap-2 text-[13px] text-slate-600 dark:text-slate-400">
                    <Lock className="w-3.5 h-3.5" aria-hidden /> Payments are handled securely by Hubtel. You enter card and Mobile Money details on Hubtel&apos;s page, not ours.
                </p>
            </Card>
        </div>
    );
}
