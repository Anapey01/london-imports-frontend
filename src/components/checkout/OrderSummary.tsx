'use client';

import Link from 'next/link';
import { Loader2, ShieldCheck, Truck } from 'lucide-react';
import { formatPrice } from '@/lib/format';
import type { CartItem } from '@/stores/cartStore';
import type { OrderItem, ExtendedCart } from '@/types';

interface OrderSummaryProps {
    currentOrderData: {
        items?: (CartItem | OrderItem)[];
        subtotal: number;
        delivery_fee: number;
        total: number;
        amount_paid?: number;
    };
    selectedItemIds: string[];
    checkoutOrder: ExtendedCart | null;
    orderNumberParam: string | null;
    paymentAmount: number;
    onSubmit: () => void;
    isSubmitting: boolean;
    isMerging?: boolean;
    activeStep: number;
}

export const Terms = () => (
    <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
        By placing your order you agree to our <Link href="/terms" className="text-sky-800 dark:text-sky-300 hover:underline">Terms</Link>,{' '}
        <Link href="/privacy" className="text-sky-800 dark:text-sky-300 hover:underline">Privacy</Link>,{' '}
        <Link href="/refunds" className="text-sky-800 dark:text-sky-300 hover:underline">Refund</Link> and{' '}
        <Link href="/shipping-policy" className="text-sky-800 dark:text-sky-300 hover:underline">Shipping</Link> policies.
    </p>
);

const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
    <div className={`flex justify-between gap-3 ${strong ? 'text-[18px] font-bold text-slate-900 dark:text-white' : 'text-[14px] text-slate-700 dark:text-slate-300'}`}>
        <span>{label}</span><span className="tabular-nums">{value}</span>
    </div>
);

const OrderSummary = ({ currentOrderData, selectedItemIds, orderNumberParam, paymentAmount, onSubmit, isSubmitting, isMerging, activeStep }: OrderSummaryProps) => {
    const itemsValue = (currentOrderData.items || [])
        .filter(i => selectedItemIds.length === 0 || selectedItemIds.includes(i.id))
        .reduce((sum, i) => sum + Number(i.unit_price || 0) * i.quantity, 0);
    const deliveryValue = Number(currentOrderData.delivery_fee || 0);
    const totalValue = itemsValue + deliveryValue;
    const amountPaid = Number(currentOrderData.amount_paid || 0);
    const balanceDue = Math.max(0, totalValue - amountPaid);
    const notReady = activeStep < 3 && !orderNumberParam;
    const disabled = isSubmitting || isMerging || notReady;

    return (
        <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
            <button
                type="button"
                onClick={onSubmit}
                disabled={disabled}
                className={`w-full h-11 rounded-full text-[15px] font-medium inline-flex items-center justify-center gap-2 ${disabled ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'}`}
            >
                {isMerging ? 'Updating your cart…' : isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Placing your order…</> : 'Place your order'}
            </button>
            {notReady
                ? <p className="mt-2 text-[13px] text-center text-slate-600 dark:text-slate-400">Choose your address and payment option to continue.</p>
                : <div className="mt-2 text-center"><Terms /></div>}

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <h2 className="text-[18px] font-bold text-slate-900 dark:text-white mb-2">Order summary</h2>
                <Row label="Items" value={formatPrice(itemsValue)} />
                <Row label="Shipping" value={formatPrice(deliveryValue)} />
                <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800">
                    <Row label="Order total" value={formatPrice(totalValue)} strong />
                </div>
                {amountPaid > 0 && <>
                    <Row label="Already paid" value={`−${formatPrice(amountPaid)}`} />
                    <Row label="Balance" value={formatPrice(balanceDue)} />
                </>}
                {paymentAmount < (amountPaid > 0 ? balanceDue : totalValue) && (
                    <div className="mt-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2">
                        <Row label="Paying now" value={formatPrice(paymentAmount)} strong />
                    </div>
                )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-[13px] text-slate-600 dark:text-slate-400">
                <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> Secure payment by Mobile Money or card</p>
                <p className="flex items-center gap-2"><Truck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> Delivered to your door anywhere in Ghana</p>
            </div>
        </div>
    );
};

export default OrderSummary;
