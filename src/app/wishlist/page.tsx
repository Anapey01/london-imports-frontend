/**
 * London's Imports - Wishlist Page
 * Saved items as a simple list: picture, name, price, add to cart, remove.
 */
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart } from 'lucide-react';
import { useWishlistStore } from '@/stores/wishlistStore';
import { getImageUrl } from '@/lib/image';
import { cleanProductName } from '@/lib/format';
import ProductRail, { AddToCartPill, Stars, cedis, type RailProduct } from '@/components/shop/ProductRail';
import { usePicks } from '@/components/home/mobile/personal';

function SavedRow({ p, onRemove }: { p: RailProduct; onRemove: () => void }) {
    const price = Number(p.price) || 0;
    const old = Number(p.old_price) || 0;
    const off = old > price && price > 0 ? Math.round((1 - price / old) * 100) : 0;
    const name = cleanProductName(p);
    return (
        <li className="flex gap-4 sm:gap-6 py-4 sm:py-5">
            <Link href={`/products/${p.slug}`} className="relative w-28 h-28 sm:w-40 sm:h-40 shrink-0 rounded-lg overflow-hidden bg-[#F7F7F8] dark:bg-slate-800">
                {p.image && <Image src={getImageUrl(p.image)} alt={name} fill sizes="(min-width:640px) 160px, 112px" className="object-cover" />}
            </Link>
            <div className="min-w-0 flex-1 flex flex-col">
                <Link href={`/products/${p.slug}`} className="text-[15px] sm:text-[17px] leading-snug text-sky-800 dark:text-sky-300 hover:underline line-clamp-2">
                    {name}
                </Link>
                {(p.rating_count || 0) > 0 && <div className="mt-1"><Stars rating={Number(p.rating) || 0} count={p.rating_count || 0} /></div>}
                <p className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                    {off > 0 && <span className="text-[16px] text-red-600">-{off}%</span>}
                    <span className="text-[19px] font-medium text-slate-900 dark:text-white">{cedis(price)}</span>
                    {off > 0 && <span className="text-[13px] text-slate-500">Was: <span className="line-through">{cedis(old)}</span></span>}
                </p>
                <div className="mt-auto pt-3 flex items-center gap-3 flex-wrap">
                    <AddToCartPill p={p} />
                    <button
                        type="button"
                        onClick={onRemove}
                        className="h-9 px-1 text-[14px] text-sky-800 dark:text-sky-300 hover:underline"
                        aria-label={`Remove ${name} from wishlist`}
                    >
                        Remove
                    </button>
                </div>
            </div>
        </li>
    );
}

export default function WishlistPage() {
    const { items, removeFromWishlist } = useWishlistStore();
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, []);

    const { data: popular = [] } = usePicks(mounted ? { ordering: '-reservations_count' } : null);
    const saved = new Set(items.map(i => i.id));
    const suggestions = (popular as unknown as RailProduct[]).filter(p => !saved.has(p.id) && p.image);
    const list = items as unknown as RailProduct[];

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-4 pb-28 md:pt-8 md:pb-16">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4 lg:space-y-6">
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 pt-5 pb-2">
                    <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <h1 className="text-[22px] sm:text-[26px] font-bold text-inherit">Your wishlist</h1>
                        {mounted && items.length > 0 && (
                            <span className="text-[15px] text-slate-600 dark:text-slate-400">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
                        )}
                    </div>

                    {!mounted ? (
                        <div className="py-16 flex justify-center">
                            <div className="w-8 h-8 border-4 border-slate-200 border-t-emerald-700 rounded-full animate-spin" role="status" aria-label="Loading" />
                        </div>
                    ) : items.length === 0 ? (
                        <div className="py-14 flex flex-col items-center text-center">
                            <Heart className="w-10 h-10 text-slate-300" strokeWidth={1.5} aria-hidden />
                            <h2 className="mt-4 text-[18px] font-bold text-slate-900 dark:text-white">Your wishlist is empty</h2>
                            <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-400 max-w-xs">
                                Tap the heart on any product to save it here for later.
                            </p>
                            <Link href="/products" className="mt-6 inline-flex h-11 px-6 items-center rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-semibold">
                                Start shopping
                            </Link>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {list.map(p => <SavedRow key={p.id} p={p} onRemove={() => removeFromWishlist(p.id)} />)}
                        </ul>
                    )}
                </section>

                {suggestions.length >= 2 && (
                    <div className="-mx-4 sm:mx-0 sm:rounded-xl overflow-hidden border-y sm:border border-slate-200 dark:border-slate-800">
                        <ProductRail title={items.length ? 'You might also like' : 'Popular right now'} products={suggestions} />
                    </div>
                )}
            </div>
        </div>
    );
}
