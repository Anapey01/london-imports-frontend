'use client';

import { Lock, ChevronLeft } from 'lucide-react';
import Link from 'next/link';

const CheckoutHeader = () => (
    <div className="mb-5 flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <Link href="/cart" className="inline-flex items-center gap-1 text-[14px] text-sky-800 dark:text-sky-300 hover:underline">
            <ChevronLeft className="w-4 h-4" /> Cart
        </Link>
        <h1 className="text-[22px] sm:text-[26px] font-medium text-inherit">Checkout</h1>
        <span className="inline-flex items-center gap-1.5 text-[14px] text-slate-600 dark:text-slate-400">
            <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> <span className="hidden sm:inline">Secure checkout</span>
        </span>
    </div>
);

export default CheckoutHeader;
