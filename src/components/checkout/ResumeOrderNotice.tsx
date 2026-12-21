'use client';

import Link from 'next/link';
import { CreditCard, AlertCircle } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

const ResumeOrderNotice = ({ orderNumber }: { orderNumber: string }) => {
    const isCancelled = useSearchParams().get('payment_cancelled') === 'true';

    return (
        <div className={`px-4 py-3 rounded-xl border flex items-start gap-3 ${isCancelled ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-900 dark:text-red-100' : 'bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-50'}`}>
            {isCancelled ? <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" /> : <CreditCard className="w-5 h-5 mt-0.5 shrink-0" />}
            <div className="flex-1 text-[14px]">
                <p className="font-bold">{isCancelled ? 'Payment was cancelled' : `Paying for order #${orderNumber}`}</p>
                <p>{isCancelled ? 'Your items are still saved. You can try the payment again below.' : 'Your delivery address is already set. Choose how much to pay.'}</p>
            </div>
            <Link href="/cart" className="shrink-0 text-[14px] underline">View cart</Link>
        </div>
    );
};

export default ResumeOrderNotice;
