/**
 * London's Imports - Mobile Bottom Navigation
 * Home, Account, Cart, Shop and Miss London. Icons only, with a bar over
 * the current tab. Slides away while the page scrolls and comes back when
 * it settles.
 */
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import AssistantOrb from '@/components/assistant/AssistantOrb';

/** Pages that have no bottom nav (they get their own action bars) */
export const isBottomNavHidden = (pathname?: string | null) =>
    !!(pathname?.startsWith('/dashboard') || pathname?.startsWith('/checkout'));

const ICON = 'w-[27px] h-[27px] text-slate-900 dark:text-white';

function HomeIcon() {
    return (
        <svg viewBox="0 0 24 24" className={ICON} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinejoin="round" aria-hidden>
            <path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-3.8v-6h-6.4v6H5A1.5 1.5 0 0 1 3.5 19z" />
        </svg>
    );
}

function AccountIcon() {
    return (
        <svg viewBox="0 0 24 24" className={ICON} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" aria-hidden>
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 20.5v-.8a4.2 4.2 0 0 1 4.2-4.2h6.6a4.2 4.2 0 0 1 4.2 4.2v.8z" strokeLinejoin="round" />
        </svg>
    );
}

/** Trolley with the item count sitting in the basket */
function CartIcon({ count }: { count: number }) {
    const label = count > 99 ? '99+' : String(count);
    return (
        <svg viewBox="0 0 28 24" className="w-[32px] h-[27px] text-slate-900 dark:text-white" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M1.5 3h3.2l3.4 12.5h13.4l3-9.5" />
            <circle cx="10" cy="20" r="1.7" fill="currentColor" stroke="none" />
            <circle cx="19.5" cy="20" r="1.7" fill="currentColor" stroke="none" />
            {count > 0 && (
                <text
                    x="15.6"
                    y="11.6"
                    textAnchor="middle"
                    fill="currentColor"
                    stroke="none"
                    fontSize={label.length > 2 ? 7 : 10.5}
                    fontWeight={800}
                    fontFamily="inherit"
                >
                    {label}
                </text>
            )}
        </svg>
    );
}

function MenuIcon() {
    return (
        <svg viewBox="0 0 24 24" className={ICON} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M4 6.5h16M4 12h16M4 17.5h16" />
        </svg>
    );
}

export default function MobileBottomNav() {
    const pathname = usePathname();
    const { itemCount } = useCartStore();
    const { isAuthenticated } = useAuthStore();
    const assistantOpen = useUIStore(s => s.isAssistantOpen);
    const setAssistantOpen = useUIStore(s => s.setAssistantOpen);
    const [mounted, setMounted] = useState(false);
    // Hidden while the page is scrolling, back as soon as it settles
    const [scrolling, setScrolling] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        let lastY = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            if (Math.abs(y - lastY) < 4) return; // ignore tiny jitters (e.g. the address bar resizing)
            lastY = y;
            setScrolling(true);
            clearTimeout(timer);
            timer = setTimeout(() => setScrolling(false), 350);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            clearTimeout(timer);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    const count = mounted ? itemCount || 0 : 0;
    const accountHref = mounted && isAuthenticated ? '/profile' : '/login';
    const accountActive = !!(pathname?.startsWith('/profile') || pathname?.startsWith('/orders') || pathname === '/login' || pathname === '/register');

    const tab = 'relative flex-1 h-full flex items-center justify-center outline-none tap-highlight-none institutional-focus';
    const bar = (on: boolean) =>
        on && !assistantOpen ? <span aria-hidden className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-11 rounded-b-full bg-slate-900 dark:bg-white" /> : null;

    // While Miss London is open the nav stays under her panel: the other tabs close her and go to their page
    const closeAssistant = () => setAssistantOpen(false);
    const line = 'border-slate-300/80 dark:border-slate-800';

    return (
        <nav
            aria-label="Main"
            data-bottom-nav
            className={`${isBottomNavHidden(pathname) ? 'hidden' : 'md:hidden'} fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-950 safe-area-bottom transition-transform duration-300 ease-out motion-reduce:transition-none ${
                assistantOpen ? 'z-[110]' : `z-50 border-t ${line} shadow-[0_-2px_10px_rgba(15,23,42,0.06)] ${scrolling ? 'translate-y-full' : 'translate-y-0'}`
            }`}
        >
            <div className="flex items-stretch h-[56px] max-w-lg mx-auto">
                {/* With Miss London open, her tab joins the panel above and the line wraps round the other four */}
                <div className={`flex flex-[4] items-stretch ${assistantOpen ? `border-t border-r rounded-tr-[18px] ${line}` : ''}`} onClick={closeAssistant}>
                <Link href="/" className={tab} aria-label="Home" aria-current={pathname === '/' ? 'page' : undefined}>
                    {bar(pathname === '/')}
                    <HomeIcon />
                </Link>
                <Link href={accountHref} className={tab} aria-label="Your account" aria-current={accountActive ? 'page' : undefined}>
                    {bar(accountActive)}
                    <AccountIcon />
                </Link>
                <Link
                    href="/cart"
                    className={tab}
                    aria-label={count ? `Cart, ${count} item${count === 1 ? '' : 's'}` : 'Cart'}
                    aria-current={pathname === '/cart' ? 'page' : undefined}
                >
                    {bar(pathname === '/cart')}
                    <CartIcon count={count} />
                </Link>
                <Link href="/products" className={tab} aria-label="Shop all products" aria-current={pathname?.startsWith('/products') ? 'page' : undefined}>
                    {bar(!!pathname?.startsWith('/products'))}
                    <MenuIcon />
                </Link>
                </div>
                <button
                    type="button"
                    className={tab}
                    aria-label={assistantOpen ? 'Close Miss London' : 'Chat with Miss London'}
                    aria-expanded={assistantOpen}
                    onClick={() => setAssistantOpen(!assistantOpen)}
                >
                    <AssistantOrb size={30} />
                </button>
            </div>
        </nav>
    );
}
