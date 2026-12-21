/**
 * London's Imports - Orders List Page
 * Same order history as the account section, for links that point to /orders.
 */
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import OrdersView from '@/components/profile/OrdersView';

export default function OrdersPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading } = useAuthStore();

    useEffect(() => {
        if (!isLoading && !isAuthenticated) router.push('/login?redirect=/orders');
    }, [isAuthenticated, isLoading, router]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-4 pb-28 md:pt-8 md:pb-16">
            <div className="max-w-5xl mx-auto px-4 sm:px-6">
                <OrdersView />
            </div>
        </div>
    );
}
