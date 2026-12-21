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

    return (
        <div className="bg-white font-sans text-slate-900 overflow-x-hidden md:min-h-screen pb-2 md:pb-20">
            <div className="max-w-6xl mx-auto px-6 relative z-20">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
                    {/* Sidebar Anchor */}
                    <div className={`w-full lg:w-52 shrink-0 hidden ${pathname === '/profile' ? '' : 'lg:block'} pt-3 md:pt-8`}>
                        <div className="sticky top-24">
                            <SidebarNav handleLogout={handleLogout} />
                        </div>
                    </div>

                    {/* Operational Viewport */}
                    {/* On phones /profile is the account hub (see profile/page.tsx) */}
                    <div className={`flex-1 min-h-0 md:min-h-[600px] ${pathname === '/profile' ? 'py-0 lg:py-8' : 'py-4 md:py-8'}`}>
                        {/* Navigation Node */}
                        {pathname !== '/profile' && (
                            <Link 
                                href="/profile"
                                className="lg:hidden inline-flex items-center gap-3 mb-10 group"
                            >
                                <div className="p-2 rounded-full border border-slate-200 group-hover:bg-slate-50 transition-colors">
                                    <svg className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                    </svg>
                                </div>
                                <span className="text-[14px] font-medium text-slate-500 group-hover:text-slate-900 transition-colors">Your account</span>
                            </Link>
                        )}
                        <div className="animate-fade-in-up">
                            {children}
                        </div>
                    </div>
                </div>
            </div>

            <style jsx global>{`
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fadeInUp 0.5s ease-out forwards;
                }
            `}</style>
        </div>
    );
}
