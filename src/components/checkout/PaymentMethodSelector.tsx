'use client';

import type { ReactNode } from 'react';
import { formatPrice } from '@/lib/format';
import CheckoutStep, { fieldClass, primaryButton } from './CheckoutStep';

interface BaseOrderItem {
    id: string;
    unit_price?: number | string;
    quantity: number;
    total_price?: number | string;
}

type PaymentType = 'FULL' | 'DEPOSIT' | 'CUSTOM' | 'BALANCE' | 'WHATSAPP';

interface PaymentMethodSelectorProps {
    paymentType: PaymentType;
    setPaymentType: (type: PaymentType) => void;
    currentOrderData: {
        total: number;
        items?: BaseOrderItem[];
        delivery_fee?: number;
        amount_paid?: number;
        subtotal?: number;
        order_number?: string;
    };
    selectedItemIds: string[];
    customAmount: string;
    setCustomAmount: (amount: string) => void;
    activeStep: number;
    setActiveStep: (step: number) => void;
    orderNumberParam?: string | null;
}

function Option({ value, current, onSelect, title, note, children }: { value: PaymentType; current: PaymentType; onSelect: (v: PaymentType) => void; title: string; note: ReactNode; children?: ReactNode }) {
    const on = current === value;
    return (
        <label className={`block rounded-lg border px-4 py-3 cursor-pointer ${on ? 'border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/40' : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
            <span className="flex items-start gap-3">
                <input type="radio" name="payment_type" value={value} checked={on} onChange={() => onSelect(value)} className="mt-1 w-4 h-4 accent-emerald-700 shrink-0" />
                <span className="flex-1">
                    <span className="block text-[15px] font-bold text-slate-900 dark:text-white">{title}</span>
                    <span className="block text-[14px] text-slate-600 dark:text-slate-400">{note}</span>
                </span>
            </span>
            {on && children}
        </label>
    );
}

const PaymentMethodSelector = ({ paymentType, setPaymentType, currentOrderData, customAmount, setCustomAmount, selectedItemIds, activeStep, setActiveStep, orderNumberParam }: PaymentMethodSelectorProps) => {
    const itemsTotal = (currentOrderData.items || [])
        .filter(i => selectedItemIds.length === 0 || selectedItemIds.includes(i.id))
        .reduce((sum, i) => sum + Number(i.unit_price || 0) * i.quantity, 0);
    const deliveryFee = Number(currentOrderData.delivery_fee || 0);
    const selectedTotal = itemsTotal + deliveryFee;
    const amountPaid = Number(currentOrderData.amount_paid || 0);
    const balanceDue = Math.max(0, selectedTotal - amountPaid);
    const depositDueToday = Math.max(0, selectedTotal - deliveryFee - amountPaid);
    const isExistingOrder = Boolean(orderNumberParam || currentOrderData.order_number);

    const summary = {
        FULL: `Pay everything now · ${formatPrice(balanceDue)}`,
        DEPOSIT: `Pay for the items now, shipping later · ${formatPrice(depositDueToday)}`,
        WHATSAPP: 'Mobile Money through WhatsApp',
        CUSTOM: `Pay part now · ${formatPrice(customAmount || 0)}`,
        BALANCE: `Pay the balance · ${formatPrice(balanceDue)}`,
    }[paymentType];

    const payLater = paymentType === 'DEPOSIT' ? balanceDue - depositDueToday : balanceDue - Number(customAmount || 0);

    return (
        <CheckoutStep n={2} title="Payment" open={activeStep === 2} summary={activeStep > 2 ? summary : undefined} onChange={activeStep > 2 ? () => setActiveStep(2) : undefined}>
            <div className="space-y-2.5">
                {paymentType === 'BALANCE' ? (
                    <div className="rounded-lg border border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/40 px-4 py-3">
                        <p className="text-[15px] font-bold">Pay the balance</p>
                        <p className="text-[14px] text-slate-600 dark:text-slate-400">{formatPrice(balanceDue)} is left on this order.</p>
                    </div>
                ) : (
                    <>
                        <Option value="FULL" current={paymentType} onSelect={setPaymentType} title="Pay everything now" note={<>{formatPrice(balanceDue)} today, shipping included</>} />
                        <Option value="DEPOSIT" current={paymentType} onSelect={setPaymentType} title="Pay for the items now, shipping later" note={<>{formatPrice(depositDueToday)} today. Pay shipping when your order reaches Ghana.</>} />
                        <Option value="WHATSAPP" current={paymentType} onSelect={setPaymentType} title="Mobile Money on WhatsApp" note="We send you the payment details on WhatsApp." />
                        <Option value="CUSTOM" current={paymentType} onSelect={setPaymentType} title="Pay part now" note={isExistingOrder ? 'Pay any amount towards your balance.' : 'Choose how much to pay today.'}>
                            <div className="mt-3 sm:ml-7 relative max-w-xs">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-slate-500">GH₵</span>
                                <input
                                    type="number"
                                    inputMode="decimal"
                                    aria-label="Amount to pay now"
                                    value={customAmount}
                                    onChange={e => { if (parseFloat(e.target.value) > balanceDue) return; setCustomAmount(e.target.value); }}
                                    placeholder="0.00"
                                    min="1"
                                    max={balanceDue}
                                    className={`${fieldClass} pl-12 tabular-nums`}
                                />
                            </div>
                        </Option>
                    </>
                )}
            </div>

            {(paymentType === 'DEPOSIT' || paymentType === 'CUSTOM') && (
                <div className="mt-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-[14px]">
                    <div className="flex justify-between"><span>Today</span><span className="font-bold tabular-nums">{formatPrice(paymentType === 'DEPOSIT' ? depositDueToday : customAmount || 0)}</span></div>
                    <div className="flex justify-between"><span>Later</span><span className="tabular-nums">{formatPrice(payLater)}</span></div>
                    <div className="flex justify-between mt-1 pt-1 border-t border-slate-200 dark:border-slate-700"><span>{isExistingOrder ? 'Balance left' : 'Order total'}</span><span className="tabular-nums">{formatPrice(isExistingOrder ? balanceDue : selectedTotal)}</span></div>
                    <p className="mt-2 text-[13px] text-slate-600 dark:text-slate-400">Your order starts shipping today. The rest is due when it arrives in Ghana.</p>
                </div>
            )}

            <button type="button" onClick={() => setActiveStep(3)} className={`mt-5 ${primaryButton}`}>
                Use this payment option
            </button>
        </CheckoutStep>
    );
};

export default PaymentMethodSelector;
