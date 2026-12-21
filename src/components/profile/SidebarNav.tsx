'use client';

/** Side menu for the account pages on wide screens. */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Package, MapPin, CreditCard, Heart, UserCog, HelpCircle, LogOut, UserRound } from 'lucide-react';

const NAV = [
    { href: '/profile', label: 'Your account', icon: UserRound, exact: true },
    { href: '/profile/orders', label: 'Your orders', icon: Package },
    { href: '/profile/locations', label: 'Your addresses', icon: MapPin },
    { href: '/profile/payments', label: 'Payments', icon: CreditCard },
    { href: '/wishlist', label: 'Your wishlist', icon: Heart },
    { href: '/profile/settings', label: 'Login & security', icon: UserCog },
    { href: '/profile/help', label: 'Help & support', icon: HelpCircle },
];

export default function SidebarNav({ handleLogout }: { handleLogout: () => void }) {
    const pathname = usePathname() || '';
    return (
        <nav aria-label="Account" className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-2">
            {NAV.map(({ href, label, icon: Icon, exact }) => {
                const active = exact ? pathname === href : pathname.startsWith(href);
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-3 px-4 h-11 text-[15px] border-l-[3px] ${active ? 'border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/30 font-bold text-slate-900 dark:text-white' : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                    >
                        <Icon className={`w-[18px] h-[18px] ${active ? 'text-emerald-700' : 'text-slate-500'}`} aria-hidden />
                        {label}
                    </Link>
                );
            })}
            <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
            <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 px-4 h-11 text-[15px] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border-l-[3px] border-transparent">
                <LogOut className="w-[18px] h-[18px] text-slate-500" aria-hidden />
                Sign out
            </button>
        </nav>
    );
}
