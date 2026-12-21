'use client';

import Image from 'next/image';
import { formatPrice, cleanProductName } from '@/lib/format';
import { getImageUrl } from '@/lib/image';
import { type CartItem } from '@/stores/cartStore';
import { type OrderItem } from '@/types';
import CheckoutStep, { primaryButton } from './CheckoutStep';
import { Terms } from './OrderSummary';

type CheckoutViewData = {
    items: (CartItem | OrderItem)[];
    subtotal: number;
    total: number;
    delivery_fee: number;
    order_number?: string;
    id?: string;
    amount_paid?: number;
};

interface ReviewItemsStepProps {
    activeStep: number;
    currentOrderData: CheckoutViewData;
    selectedItemIds: string[];
    checkoutOrder: unknown;
    orderNumberParam: string | null;
    isLoading: boolean;
    onSubmit: () => void;
}

export default function ReviewItemsStep({ activeStep, currentOrderData, selectedItemIds, checkoutOrder, orderNumberParam, isLoading, onSubmit }: ReviewItemsStepProps) {
    const items = (currentOrderData.items || []).filter(item =>
        checkoutOrder || orderNumberParam || selectedItemIds.length === 0 || selectedItemIds.includes(item.id));
    const count = items.reduce((n, i) => n + i.quantity, 0);

    return (
        <CheckoutStep n={3} title="Review your items" open={activeStep === 3} summary={`${count} item${count === 1 ? '' : 's'}`}>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                {items.map(item => (
                    <li key={item.id} className="flex gap-4 py-3">
                        <div className="relative w-20 h-20 shrink-0 rounded-lg bg-slate-50 dark:bg-slate-800 overflow-hidden">
                            {item.product.image && <Image src={getImageUrl(item.product.image)} alt="" fill sizes="80px" className="object-cover" />}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-[15px] leading-snug text-slate-900 dark:text-white line-clamp-2">{cleanProductName(item.product)}</p>
                            <p className="mt-0.5 text-[14px] text-slate-600 dark:text-slate-400">
                                {[item.selected_color && `Colour: ${item.selected_color}`, item.selected_size && `Option: ${item.selected_size}`, `Qty: ${item.quantity}`].filter(Boolean).join(' · ')}
                            </p>
                            <p className="mt-0.5 text-[15px] font-bold text-slate-900 dark:text-white">{formatPrice(item.total_price)}</p>
                        </div>
                    </li>
                ))}
            </ul>

            <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
                <button type="button" onClick={() => onSubmit()} disabled={isLoading} className={primaryButton}>
                    {isLoading ? 'Placing your order…' : 'Place your order'}
                </button>
                <Terms />
            </div>
        </CheckoutStep>
    );
}
