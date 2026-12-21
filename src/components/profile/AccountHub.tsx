'use client';

/**
 * Mobile "You" page at /profile: greeting, quick pills, the shopper's
 * orders, things to buy again, categories they've been browsing, their
 * wishlist, then every account setting.
 */
import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronRight, Settings, Truck, Package, MapPin, CreditCard, Heart, HelpCircle, UserCog, LogOut } from 'lucide-react';
import { ordersAPI } from '@/lib/api';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useViewedGroups } from '@/components/home/mobile/personal';
import type { Order } from '@/types';

type OrderProduct = { slug: string; name: string; image?: string | null; price?: number | string; display_name?: string; short_name?: string };

/** Orders that never went through: nothing to show or buy again from them */
const DEAD = new Set(['CANCELLED', 'FAILED', 'ABANDONED', 'REFUNDED']);

export function useMyOrders(enabled = true) {
    return useQuery({
        queryKey: ['my-orders'],
        queryFn: async () => {
            const res = await ordersAPI.list();
            return (res.data?.results || res.data || []) as Order[];
        },
        enabled,
        staleTime: 1000 * 60 * 2,
    });
}

const productsOf = (o: Order) =>
    (o.items || []).map(i => i.product as unknown as OrderProduct).filter(p => p?.slug);

function SectionHead({ title, href, id }: { title: string; href: string; id?: string }) {
    return (
        <Link href={href} id={id} className="flex items-center justify-between px-4 mb-3 scroll-mt-28">
            <h2 className="text-[20px] font-bold text-slate-900 dark:text-white">{title}</h2>
            <ArrowRight className="w-6 h-6 text-slate-900 dark:text-white" strokeWidth={1.8} />
        </Link>
    );
}

const tile = 'relative rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden';

export default function AccountHub({ onLogout }: { onLogout: () => void }) {
    const user = useAuthStore(s => s.user);
    const isAuthenticated = useAuthStore(s => s.isAuthenticated);
    const wishlist = useWishlistStore(s => s.items);
    const { groups } = useViewedGroups();
    const { data: orders = [], isLoading } = useMyOrders(isAuthenticated);

    const placed = useMemo(() => orders.filter(o => !DEAD.has(o.state) && productsOf(o).length), [orders]);

    const buyAgain = useMemo(() => {
        const seen = new Set<string>();
        const out: OrderProduct[] = [];
        for (const o of placed) {
            if (o.state === 'PENDING_PAYMENT') continue;
            for (const p of productsOf(o)) {
                if (seen.has(p.slug)) continue;
                seen.add(p.slug);
                out.push(p);
            }
        }
        return out.slice(0, 10);
    }, [placed]);

    const name = user?.first_name?.trim() || user?.username?.split('@')[0] || 'there';
    const initial = name.charAt(0).toUpperCase();

    const pills = [
        { label: 'Orders', href: '/profile/orders' },
        { label: 'Buy again', href: '#buy-again' },
        { label: 'Account', href: '/profile/settings' },
        { label: 'Payments', href: '/profile/payments' },
        { label: 'Wishlist', href: '/wishlist' },
        { label: 'Track', href: '/track' },
    ];

    const links = [
        { label: 'Your orders', href: '/profile/orders', icon: Package },
        { label: 'Track a package', href: '/track', icon: Truck },
        { label: 'Your addresses', href: '/profile/locations', icon: MapPin },
        { label: 'Payments', href: '/profile/payments', icon: CreditCard },
        { label: 'Your wishlist', href: '/wishlist', icon: Heart },
        { label: 'Login & security', href: '/profile/settings', icon: UserCog },
        { label: 'Help & support', href: '/profile/help', icon: HelpCircle },
    ];

    return (
        <div className="-mx-6 pb-10 bg-white dark:bg-slate-950 text-slate-900 dark:text-white">
            {/* Greeting */}
            <div className="flex items-center gap-3 px-4 pt-3 pb-3">
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-400 to-sky-600 text-white flex items-center justify-center text-[15px] font-bold shrink-0" aria-hidden>
                    {initial}
                </span>
                <p className="flex-1 min-w-0 text-[17px] truncate">
                    Hello, <span className="font-semibold">{name}</span>
                </p>
                <Link href="/track" aria-label="Track a package" className="p-2 rounded-full active:bg-slate-100 dark:active:bg-slate-800">
                    <Truck className="w-6 h-6" strokeWidth={1.7} />
                </Link>
                <Link href="/profile/settings" aria-label="Account settings" className="p-2 -mr-2 rounded-full active:bg-slate-100 dark:active:bg-slate-800">
                    <Settings className="w-6 h-6" strokeWidth={1.7} />
                </Link>
            </div>

            {/* Quick pills */}
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-4 pb-4">
                {pills.map(p => (
                    <Link
                        key={p.label}
                        href={p.href}
                        className="shrink-0 px-6 h-11 inline-flex items-center rounded-full border border-slate-400/70 dark:border-slate-600 text-[15px] active:bg-slate-100 dark:active:bg-slate-800"
                    >
                        {p.label}
                    </Link>
                ))}
            </div>

            {/* Your orders */}
            <section className="pt-2 pb-5" aria-label="Your orders">
                <SectionHead title="Your orders" href="/profile/orders" />
                {isLoading ? (
                    <div className="flex gap-3 px-4">
                        {[0, 1].map(i => <div key={i} className="w-[62vw] max-w-[260px] aspect-[1.45] shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}
                    </div>
                ) : placed.length ? (
                    <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
                        {placed.slice(0, 8).map(o => {
                            const pics = productsOf(o).filter(p => p.image).slice(0, 2);
                            return (
                                <Link key={o.order_number} href={`/orders/${o.order_number}`} className={`${tile} w-[62vw] max-w-[260px] aspect-[1.45] shrink-0 flex items-center justify-center gap-2 p-4`}>
                                    {pics.map(p => (
                                        <span key={p.slug} className="relative flex-1 h-full max-w-[50%]">
                                            <Image src={getImageUrl(p.image)} alt="" fill sizes="30vw" className="object-contain" />
                                        </span>
                                    ))}
                                    <span className="absolute left-3 bottom-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-white/90 dark:bg-slate-900/90 rounded px-1.5">
                                        {o.state_display || o.state}
                                    </span>
                                </Link>
                            );
                        })}
                        <Link href="/profile/orders" className={`${tile} w-[30vw] max-w-[130px] aspect-[0.72] shrink-0 flex items-center justify-center`}>
                            <span className="w-12 h-12 rounded-full border border-slate-400 flex items-center justify-center">
                                <ArrowRight className="w-5 h-5" />
                            </span>
                            <span className="sr-only">See all orders</span>
                        </Link>
                    </div>
                ) : (
                    <div className="mx-4 rounded-xl border border-slate-300/80 dark:border-slate-700 p-4 flex items-center justify-between gap-3">
                        <p className="text-[14px] text-slate-600 dark:text-slate-300">You haven&apos;t placed an order yet.</p>
                        <Link href="/products" className="shrink-0 h-9 px-4 inline-flex items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[14px] font-medium">Start shopping</Link>
                    </div>
                )}
            </section>

            {/* Buy again */}
            {buyAgain.length > 0 && (
                <section className="pb-5" aria-label="Buy again">
                    <SectionHead title="Buy again" href="#buy-again" id="buy-again" />
                    <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
                        {buyAgain.map(p => (
                            <Link key={p.slug} href={`/products/${p.slug}`} className={`${tile} w-[30vw] max-w-[140px] aspect-square shrink-0`}>
                                {p.image && <Image src={getImageUrl(p.image)} alt={cleanProductName(p)} fill sizes="30vw" className="object-contain p-3" />}
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Keep shopping for */}
            {groups.length > 0 && (
                <section className="pb-5" aria-label="Keep shopping for">
                    <SectionHead title="Keep shopping for" href="/products" />
                    <div className="grid grid-cols-3 gap-x-2.5 gap-y-4 px-4">
                        {groups.slice(0, 6).map(g => (
                            <Link key={g.slug} href={`/products?category=${g.slug}`} className="min-w-0">
                                <div className={`${tile} aspect-square`}>
                                    <Image src={getImageUrl(g.latest.image)} alt="" fill sizes="31vw" className="object-contain p-2.5" />
                                </div>
                                <p className="mt-1.5 text-[14px] leading-tight truncate">{g.name}</p>
                                <p className="text-[12px] text-slate-500 dark:text-slate-400">{g.count} viewed</p>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Wishlist */}
            {wishlist.length > 0 && (
                <section className="pb-5" aria-label="Your wishlist">
                    <SectionHead title="Your wishlist" href="/wishlist" />
                    <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
                        {wishlist.slice(0, 10).map(p => (
                            <Link key={p.id} href={`/products/${p.slug}`} className="w-[30vw] max-w-[140px] shrink-0">
                                <div className={`${tile} aspect-square`}>
                                    {p.image && <Image src={getImageUrl(p.image)} alt="" fill sizes="30vw" className="object-contain p-3" />}
                                </div>
                                <p className="mt-1.5 text-[13px] truncate">{cleanProductName(p)}</p>
                                <p className="text-[14px] font-semibold">{formatPrice(p.price).replace(/\.00$/, '')}</p>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Account */}
            <section className="pt-2" aria-label="Your account">
                <h2 className="px-4 mb-1 text-[20px] font-bold">Your account</h2>
                <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                    {links.map(l => (
                        <li key={l.href + l.label}>
                            <Link href={l.href} className="flex items-center gap-3.5 px-4 h-14 active:bg-slate-50 dark:active:bg-slate-900">
                                <l.icon className="w-5 h-5 text-slate-500 dark:text-slate-400" strokeWidth={1.7} />
                                <span className="flex-1 text-[16px]">{l.label}</span>
                                <ChevronRight className="w-5 h-5 text-slate-400" />
                            </Link>
                        </li>
                    ))}
                    <li>
                        <button type="button" onClick={onLogout} className="w-full flex items-center gap-3.5 px-4 h-14 text-left active:bg-slate-50 dark:active:bg-slate-900">
                            <LogOut className="w-5 h-5 text-slate-500 dark:text-slate-400" strokeWidth={1.7} />
                            <span className="flex-1 text-[16px]">Sign out</span>
                        </button>
                    </li>
                </ul>
            </section>
        </div>
    );
}
