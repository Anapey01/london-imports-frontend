'use client';

/**
 * A titled, sideways-scrolling row of products with ratings, price and an
 * "Add to cart" button. Used under the cart.
 */
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Star, Check, Loader2 } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';
import { useCartStore, type Product } from '@/stores/cartStore';
import { useToast } from '@/components/Toast';
import { trackAddToCart } from '@/lib/analytics';

export interface RailProduct {
    id: string;
    slug: string;
    name: string;
    image?: string | null;
    price: number | string;
    old_price?: number | string | null;
    rating?: number | string | null;
    rating_count?: number | null;
    available_sizes?: string[];
    available_colors?: string[];
    display_name?: string;
    short_name?: string;
}

export const cedis = (v: number | string) => formatPrice(v).replace(/\.00$/, '');

export function Stars({ rating, count }: { rating: number; count: number }) {
    return (
        <span className="flex items-center gap-1 text-[13px] text-slate-600 dark:text-slate-300">
            <span className="flex" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map(i => (
                    <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${rating >= i - 0.25 ? 'fill-amber-400 text-amber-400' : rating >= i - 0.75 ? 'fill-amber-400/50 text-amber-400' : 'text-amber-400'}`}
                        strokeWidth={1.5}
                    />
                ))}
            </span>
            {count.toLocaleString()}
        </span>
    );
}

/** Adds straight to the cart, or opens the product when a size or colour must be picked first. */
export function AddToCartPill({ p, className = '' }: { p: RailProduct; className?: string }) {
    const router = useRouter();
    const addToCart = useCartStore(s => s.addToCart);
    const { showToast } = useToast();
    const [state, setState] = useState<'idle' | 'adding' | 'done'>('idle');
    const needsChoice = !!(p.available_sizes?.length || p.available_colors?.length);

    const onClick = async () => {
        if (needsChoice) {
            router.push(`/products/${p.slug}`);
            return;
        }
        try {
            setState('adding');
            await addToCart({ ...(p as unknown as Product), image: p.image || '' });
            setState('done');
            showToast(`Added ${cleanProductName(p)} to cart`, 'success');
            setTimeout(() => trackAddToCart(p), 0);
            setTimeout(() => setState('idle'), 2000);
        } catch {
            setState('idle');
            showToast('Failed to add to cart', 'error');
        }
    };

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={state === 'adding'}
            className={`h-9 px-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-[14px] font-medium active:scale-[0.97] transition ${className}`}
        >
            {state === 'adding' ? <Loader2 className="w-4 h-4 animate-spin" /> : state === 'done' ? <><Check className="w-4 h-4" strokeWidth={2.5} /> Added</> : needsChoice ? 'Choose options' : 'Add to cart'}
        </button>
    );
}

export function RailCard({ p }: { p: RailProduct }) {
    const price = Number(p.price) || 0;
    const old = Number(p.old_price) || 0;
    const off = old > price && price > 0 ? Math.round((1 - price / old) * 100) : 0;
    const rating = Number(p.rating) || 0;
    return (
        <div className="w-[46vw] max-w-[220px] md:w-[250px] md:max-w-none shrink-0 flex flex-col">
            <Link href={`/products/${p.slug}`} className="block">
                <div className="relative aspect-square rounded-lg bg-[#F7F7F8] dark:bg-slate-800 overflow-hidden">
                    {p.image && <Image src={getImageUrl(p.image)} alt="" fill sizes="(min-width:768px) 250px, 46vw" className="object-cover" />}
                </div>
                <p className="mt-2 text-[14px] leading-snug text-sky-800 dark:text-sky-300 line-clamp-2">{cleanProductName(p)}</p>
            </Link>
            {(p.rating_count || 0) > 0 && <Stars rating={rating} count={p.rating_count || 0} />}
            <p className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
                {off > 0 && <span className="text-[16px] text-red-600">-{off}%</span>}
                <span className="text-[17px] font-medium text-slate-900 dark:text-white">{cedis(price)}</span>
            </p>
            {off > 0 && <p className="text-[12px] text-slate-500">Was: <span className="line-through">{cedis(old)}</span></p>}
            <div className="mt-auto pt-2">
                <AddToCartPill p={p} />
            </div>
        </div>
    );
}

export default function ProductRail({ title, products }: { title: string; products: RailProduct[] }) {
    if (products.length < 2) return null;
    return (
        <section className="bg-white dark:bg-slate-950 py-5" aria-label={title}>
            <h2 className="px-4 mb-3 text-[19px] font-bold text-slate-900 dark:text-white">{title}</h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-1">
                {products.map(p => <RailCard key={p.slug} p={p} />)}
            </div>
        </section>
    );
}
