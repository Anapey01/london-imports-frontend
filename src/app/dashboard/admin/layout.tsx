/**
 * London's Imports - Admin Dashboard Layout
 * Protected route wrapper with sidebar for admins only
 */
'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import AdminSidebar from '@/components/dashboard/AdminSidebar';
import AdminConciergeDrawer from '@/components/admin/AdminConciergeDrawer';

const PAGE_TITLES: Record<string, string> = {
    '': 'Dashboard',
    orders: 'Orders',
    products: 'Products',
    users: 'Customers',
    vendors: 'Sellers',
    payments: 'Money transfers',
    logistics: 'Deliveries',
    checkers: 'Checkers & agents',
    analytics: 'Sales reports',
    banners: 'Banners',
    blog: 'Blog posts',
    gallery: 'Delivery photos',
    broadcast: 'Send messages',
    claims: 'Miss London',
    settings: 'Settings',
    tutorials: 'Help & guides',
};

interface User {
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    role: string;
    is_staff: boolean;
    is_superuser: boolean;
    avatar?: string;
}

export default function AdminDashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const { user: storeUser, isAuthenticated, isLoading: authLoading } = useAuthStore();
    const [user, setUser] = useState<User | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [checking, setChecking] = useState(true);
    // Wait for the saved sign-in to load before deciding to send someone to the login page
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
        const t = setTimeout(() => {
            if (useAuthStore.persist.hasHydrated()) setHydrated(true);
        }, 0);
        return () => {
            unsub();
            clearTimeout(t);
        };
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        // If authStore says we're not authenticated and it's not loading, redirect
        if (!authLoading && !isAuthenticated) {
            router.push('/admin/login');
            return;
        }

        // If authenticated, check roles
        if (isAuthenticated && storeUser) {
            if (storeUser.role !== 'ADMIN' && !storeUser.is_staff && !storeUser.is_superuser) {
                router.push('/admin/login');
                return;
            }
            setUser(storeUser as unknown as User);
            setChecking(false);
        }
    }, [hydrated, isAuthenticated, storeUser, authLoading, router]);

    if (authLoading || checking) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white">
                <div className="hidden md:block fixed inset-y-0 left-0 w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800" />
                <main className="ml-0 md:ml-64 min-h-screen flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-9 h-9 border-4 border-emerald-700 border-t-transparent rounded-full animate-spin" />
                        <p className="text-sm text-slate-500">Loading dashboard…</p>
                    </div>
                </main>
            </div>
        );
    }

    if (!user) return null;

    const section = pathname.replace(/^\/dashboard\/admin\/?/, '').split('/')[0];
    const pageTitle = PAGE_TITLES[section] ?? 'Dashboard';
    const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

    return (
        <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white print:bg-white print:text-slate-900 print:min-h-0`}>
            <div className="print:hidden">
                <AdminSidebar
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                />
            </div>

            {/* Main Content Area */}
            <main className="ml-0 md:ml-64 min-h-screen min-w-0 overflow-x-hidden print:!ml-0 print:min-h-0 print:p-0">
                {/* 1. Header */}
                <div className="sticky top-0 z-[30] bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 print:hidden">
                    <div className="max-w-[1600px] mx-auto px-4 h-16 sm:px-6 md:px-8 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                            <button
                                onClick={() => setIsSidebarOpen(true)}
                                aria-label="Open menu"
                                className="md:hidden p-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                            <h1 className="text-lg sm:text-xl font-bold text-inherit truncate">{pageTitle}</h1>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                            <div className="hidden sm:block text-right leading-tight">
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">{displayName}</p>
                                <p className="text-xs text-slate-500">Admin</p>
                            </div>
                            <div className="w-9 h-9 rounded-full bg-emerald-700 text-white flex items-center justify-center text-sm font-semibold shrink-0">
                                {(user.first_name?.[0] || user.username?.[0] || 'A').toUpperCase()}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. DASHBOARD CONTENT */}
                <div className="w-full max-w-[1400px] mx-auto px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 print:p-0 print:m-0">
                    {children}
                </div>

                {/* Miss London Admin Concierge */}
                <AdminConciergeDrawer />
            </main>
        </div>
    );
}
