'use client';

/**
 * Shared pieces for the account pages, so orders, addresses, payments,
 * login & security and help all look the same.
 */
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ordersAPI } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import type { Order } from '@/types';

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
    return (
        <div className="flex items-end justify-between gap-4 mb-4 md:mb-6">
            <div>
                <h1 className="text-[24px] md:text-[28px] font-bold leading-tight text-inherit">{title}</h1>
                {sub && <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-400">{sub}</p>}
            </div>
            {action}
        </div>
    );
}

export function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
    return (
        <section className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 ${className}`}>
            {title && <h2 className="text-[18px] font-bold text-slate-900 dark:text-white mb-3">{title}</h2>}
            {children}
        </section>
    );
}

export const outlineButton = 'h-10 px-5 inline-flex items-center justify-center rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[14px] font-medium text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50';
export const darkButton = 'h-10 px-5 inline-flex items-center justify-center rounded-full bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-[14px] font-medium';
export const greenButton = 'h-10 px-5 inline-flex items-center justify-center rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[14px] font-medium disabled:opacity-50';
export const linkClass = 'text-sky-800 dark:text-sky-300 hover:underline';

/** The signed-in customer's orders (empty carts left out). Shared cache key with the rest of the site. */
export function useMyOrders() {
    const { isAuthenticated } = useAuthStore();
    const query = useQuery({
        queryKey: ['orders'],
        queryFn: () => ordersAPI.list(),
        enabled: isAuthenticated,
    });
    const raw = query.data?.data?.results || query.data?.data || [];
    const orders = (Array.isArray(raw) ? raw : []).filter((o: Order) => (o.items_count ?? o.items?.length ?? 0) > 0) as Order[];
    return { orders, isLoading: query.isLoading, refetch: query.refetch };
}

export const num = (v: unknown) => Number(v) || 0;

export function orderStatus(o: Order): { label: string; tone: 'green' | 'red' | 'dark' | 'muted' } {
    const balance = num(o.balance_due);
    const paid = num(o.amount_paid);
    if (['CANCELLED', 'FAILED', 'REFUNDED', 'ABANDONED'].includes(o.state)) return { label: o.state_display || 'Cancelled', tone: 'muted' };
    if (o.state === 'DELIVERED') return { label: 'Delivered', tone: 'green' };
    if (['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'ARRIVED'].includes(o.state)) return { label: o.state_display || 'On the way', tone: 'dark' };
    if (balance > 0) return { label: paid > 0 ? 'Part paid' : 'Waiting for payment', tone: 'red' };
    return { label: 'Paid', tone: 'green' };
}

export const toneClass = {
    green: 'text-emerald-800 dark:text-emerald-400',
    red: 'text-red-700 dark:text-red-400',
    dark: 'text-slate-900 dark:text-white',
    muted: 'text-slate-500',
};
