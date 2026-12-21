'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/authStore';
import SidebarNav from '@/components/profile/SidebarNav';

export default function ProfileLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, isAuthenticated, isLoading: authLoading, fetchUser, logout } = useAuthStore();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    // The saved sign-in is only readable after the first client render; deciding
    // before that sent signed-in shoppers who opened /profile directly to /login.
    const [ready, setReady] = useState(false);
    useEffect(() => setReady(true), []);

    useEffect(() => {
        if (!ready) return;
        if (!authLoading && !isAuthenticated) {
            router.push('/login');
            return;
        }
        
        if (isAuthenticated) {
            fetchUser();
        }
    }, [ready, isAuthenticated, authLoading, router, fetchUser]);

    const handleLogout = () => {
        logout();
        router.push('/');
    };

    if (authLoading || !user) {
        return (
            <div className="min-h-screen bg-surface">
                <div className="max-w-6xl mx-auto px-6 py-6">
                    <div className="flex flex-col lg:flex-row gap-8">
                        <div className="w-full lg:w-52 shrink-0 space-y-2">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="h-10 rounded-lg animate-pulse bg-surface-card" />
                            ))}
                        </div>
                        <div className="flex-1 space-y-6">
                            <div className="h-8 w-32 rounded animate-pulse bg-surface-card" />
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                {[...Array(4)].map((_, i) => (
                                    <div key={i} className="h-20 rounded-xl animate-pulse bg-surface-card" />
                                ))}
                            </div>
                            <div className="h-64 rounded-xl animate-pulse bg-surface-card" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const isHub = pathname === '/profile';
    return (
        <div className={`${isHub ? 'bg-white dark:bg-slate-950' : 'bg-slate-50 dark:bg-slate-950'} text-slate-900 overflow-x-hidden md:min-h-screen pb-28 md:pb-16`}>
            <div className={`max-w-6xl mx-auto ${isHub ? 'px-6' : 'px-4 sm:px-6'}`}>
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                    {!isHub && (
                        <div className="hidden lg:block w-60 shrink-0 pt-8">
                            <div className="sticky top-28">
                                <SidebarNav handleLogout={handleLogout} />
                            </div>
                        </div>
                    )}
                    <div className={`flex-1 min-w-0 ${isHub ? 'py-0 lg:py-8' : 'pt-3 md:pt-8'}`}>
                        {!isHub && (
                            <Link href="/profile" className="lg:hidden inline-flex items-center gap-1 mb-3 text-[14px] text-sky-800 dark:text-sky-300 hover:underline">
                                ‹ Your account
                            </Link>
                        )}
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
