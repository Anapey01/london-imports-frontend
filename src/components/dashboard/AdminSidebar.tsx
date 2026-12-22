/**
 * London's Imports - Admin Dashboard Sidebar
 * Navigation for admin dashboard, styled like the store's account pages
 */
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import NextImage from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { authAPI, adminAPI } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard,
    Users,
    Store,
    ShoppingBag,
    Package,
    BarChart3,
    FileText,
    Settings,
    PlayCircle,
    LogOut,
    Truck,
    X,
    LayoutPanelTop,
    Mail,
    ArrowRightLeft,
    Image,
    Ticket,
    ExternalLink,
} from 'lucide-react';

interface AdminSidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

type NavLink = {
    name: string;
    href: string;
    icon: typeof LayoutDashboard;
    isMissLondon?: boolean;
    badge?: number;
};

export default function AdminSidebar({ isOpen = false, onClose }: AdminSidebarProps) {
    const { logout } = useAuthStore();
    const pathname = usePathname();
    const router = useRouter();

    const [pendingClaimsCount, setPendingClaimsCount] = useState<number>(0);

    useEffect(() => {
        let isMounted = true;
        const checkClaims = async () => {
            if (typeof document !== 'undefined' && document.hidden) {
                return;
            }
            try {
                const res = await adminAPI.getUSSDClaims();
                if (isMounted && res.data?.claims) {
                    const pending = res.data.claims.filter((c: { status: string }) => c.status === 'PENDING_AUDIT');
                    setPendingClaimsCount(pending.length);
                }
            } catch {
                // Silently fallback
            }
        };
        checkClaims();
        // Every 3 minutes, to spare the server
        const interval = setInterval(checkClaims, 180000);

        const onVisibilityChange = () => {
            if (!document.hidden) {
                checkClaims();
            }
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            isMounted = false;
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, []);

    const groups: { title: string; links: NavLink[] }[] = [
        {
            title: 'Shop',
            links: [
                { name: 'Dashboard', href: '/dashboard/admin', icon: LayoutDashboard },
                { name: 'Orders', href: '/dashboard/admin/orders', icon: ShoppingBag },
                { name: 'Products', href: '/dashboard/admin/products', icon: Package },
                { name: 'Customers', href: '/dashboard/admin/users', icon: Users },
                { name: 'Sellers', href: '/dashboard/admin/vendors', icon: Store },
            ],
        },
        {
            title: 'Money & delivery',
            links: [
                { name: 'Money transfers', href: '/dashboard/admin/payments/transfer', icon: ArrowRightLeft },
                { name: 'Deliveries', href: '/dashboard/admin/logistics', icon: Truck },
                { name: 'Checkers & agents', href: '/dashboard/admin/checkers', icon: Ticket },
                { name: 'Sales reports', href: '/dashboard/admin/analytics', icon: BarChart3 },
            ],
        },
        {
            title: 'Content',
            links: [
                { name: 'Banners', href: '/dashboard/admin/banners', icon: LayoutPanelTop },
                { name: 'Blog posts', href: '/dashboard/admin/blog', icon: FileText },
                { name: 'Delivery photos', href: '/dashboard/admin/gallery', icon: Image },
                { name: 'Send messages', href: '/dashboard/admin/broadcast', icon: Mail },
            ],
        },
        {
            title: 'Help',
            links: [
                {
                    name: 'Miss London',
                    href: '/dashboard/admin/claims',
                    icon: LayoutDashboard,
                    isMissLondon: true,
                    badge: pendingClaimsCount > 0 ? pendingClaimsCount : undefined,
                },
                { name: 'Settings', href: '/dashboard/admin/settings', icon: Settings },
                { name: 'Help & guides', href: '/dashboard/admin/tutorials', icon: PlayCircle },
            ],
        },
    ];

    const handleLogout = async () => {
        try {
            await authAPI.logout();
            logout();
            router.push('/admin/login');
        } catch (error) {
            console.error('Logout failed', error);
        }
    };

    return (
        <>
            {/* Backdrop for mobile */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[50] md:hidden bg-slate-900/50"
                        onClick={onClose}
                    />
                )}
            </AnimatePresence>

            <aside
                className={`w-64 max-w-[85vw] h-[100dvh] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col fixed left-0 top-0 z-[60] transition-transform duration-300 ${
                    isOpen ? 'translate-x-0' : '-translate-x-full'
                } md:translate-x-0`}
            >
                {/* Brand */}
                <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
                    <Link href="/dashboard/admin" onClick={onClose} className="flex items-center gap-3 min-w-0">
                        <div className="relative w-9 h-9 border border-slate-900 dark:border-slate-600 overflow-hidden shrink-0">
                            <NextImage src="/logo.jpg" alt="London's Imports" fill sizes="36px" className="object-cover" />
                        </div>
                        <div className="flex flex-col leading-none min-w-0">
                            <span className="text-lg font-serif font-bold text-slate-900 dark:text-white">LONDON&apos;S</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Imports admin</span>
                        </div>
                    </Link>
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="md:hidden p-2 -mr-2 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 py-4 px-3 overflow-y-auto custom-scrollbar">
                    {groups.map((group) => (
                        <div key={group.title} className="mb-4">
                            <p className="px-3 mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{group.title}</p>
                            {group.links.map((link) => {
                                const isActive =
                                    pathname === link.href ||
                                    (link.href !== '/dashboard/admin' && pathname.startsWith(link.href));
                                return (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        onClick={() => {
                                            if (onClose) onClose();
                                            if (link.isMissLondon) {
                                                window.dispatchEvent(new CustomEvent('open-admin-concierge'));
                                            }
                                        }}
                                        className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border-l-4 text-sm transition-colors ${
                                            isActive
                                                ? 'border-emerald-700 bg-emerald-50 text-emerald-800 font-semibold dark:bg-emerald-950/40 dark:text-emerald-300'
                                                : 'border-transparent text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
                                        }`}
                                    >
                                        <span className="flex items-center gap-3 min-w-0">
                                            {link.isMissLondon ? (
                                                <span className="relative w-5 h-5 rounded-full overflow-hidden shrink-0 border border-slate-200">
                                                    <NextImage src="/images/miss-london.png" alt="" fill sizes="20px" className="object-cover object-top" />
                                                </span>
                                            ) : (
                                                <link.icon
                                                    className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}`}
                                                    strokeWidth={1.75}
                                                />
                                            )}
                                            <span className="truncate">{link.name}</span>
                                        </span>
                                        {link.badge !== undefined && link.badge > 0 && (
                                            <span className="min-w-5 px-1.5 py-0.5 text-xs font-semibold text-center rounded-full bg-red-600 text-white">
                                                {link.badge}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {/* Footer */}
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
                    <a
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sky-800 dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-900"
                    >
                        <ExternalLink className="w-[18px] h-[18px]" strokeWidth={1.75} />
                        View the shop
                    </a>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-3 py-2 w-full rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                    >
                        <LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} />
                        Sign out
                    </button>
                </div>
            </aside>
        </>
    );
}
