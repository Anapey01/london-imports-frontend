'use client';

/**
 * Desktop products page: one product per row, photo on the left and the
 * details beside it, sitting straight on the page backdrop.
 * Also the strip of most-reserved products shown above the list.
 */
import Link from 'next/link';
import Image from 'next/image';
import { Heart } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName } from '@/lib/format';
import { useWishlistStore } from '@/stores/wishlistStore';
import { trackAddToWishlist, trackSelectItem } from '@/lib/analytics';
import { usePicks } from '@/components/home/mobile/personal';
import { AddToCartPill, Stars, type RailProduct } from '@/components/shop/ProductRail';

export interface ListProduct extends RailProduct {
    subtitle?: string;
    category?: { name?: string } | string | null;
    reservations_count?: number;
    preorder_status?: string;
    delivery_window_text?: string;
}

function Price({ value, old }: { value: number; old?: number }) {
    const [whole, pesewas] = value.toFixed(2).split('.');
    return (
        <p className="flex items-baseline gap-2 flex-wrap">
            <span className="inline-flex items-start text-slate-900 dark:text-white leading-none">
                <span className="text-[13px] mt-[4px] mr-0.5">GH₵</span>
                <span className="text-[30px] font-medium">{Number(whole).toLocaleString()}</span>
                {pesewas !== '00' && <span className="text-[13px] mt-[4px] ml-0.5">{pesewas}</span>}
            </span>
            {!!old && old > value && <span className="text-[14px] text-slate-600 dark:text-slate-400">Was: <span className="line-through">GH₵{old.toLocaleString()}</span></span>}
        </p>
    );
}

function WishButton({ p, className = '' }: { p: ListProduct; className?: string }) {
    const add = useWishlistStore(s => s.addToWishlist);
    const remove = useWishlistStore(s => s.removeFromWishlist);
    const saved = useWishlistStore(s => s.items.some(i => i.id === p.id));
    return (
        <button
            type="button"
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            aria-pressed={saved}
            suppressHydrationWarning
            onClick={() => {
                if (saved) return remove(p.id);
                add({ id: p.id, name: p.name, slug: p.slug, price: Number(p.price), image: p.image || '' });
                setTimeout(() => trackAddToWishlist(p as never), 0);
            }}
            className={`w-11 h-11 rounded-full bg-white/90 dark:bg-slate-900/90 shadow-sm flex items-center justify-center cursor-pointer ${saved ? 'text-rose-500' : 'text-slate-900 dark:text-white'} ${className}`}
        >
            <Heart className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} strokeWidth={1.8} suppressHydrationWarning />
        </button>
    );
}

const statusLine = (p: ListProduct) =>
    p.preorder_status === 'READY_TO_SHIP' ? { text: 'In stock in Ghana', tone: 'text-emerald-700 dark:text-emerald-400' }
        : p.delivery_window_text ? { text: `Pre-order · arrives in ${p.delivery_window_text}`, tone: 'text-slate-700 dark:text-slate-300' }
            : { text: 'Pre-order from China', tone: 'text-slate-700 dark:text-slate-300' };

export default function ProductListRow({ p, priority = false }: { p: ListProduct; priority?: boolean }) {
    const href = `/products/${p.slug}`;
    const rating = Number(p.rating) || 0;
    const category = typeof p.category === 'object' ? p.category?.name : undefined;
    const line = statusLine(p);
    const name = cleanProductName(p);
    const sub = [p.subtitle, category].find(t => t && t.trim().toLowerCase() !== name.toLowerCase() && t.trim().toLowerCase() !== p.name.toLowerCase());
    return (
        <article className="flex gap-7 py-6 border-b border-slate-900/10 dark:border-white/10">
            <div className="relative w-[300px] shrink-0">
                <Link href={href} onClick={() => setTimeout(() => trackSelectItem(p as never), 0)} className="block relative aspect-square" tabIndex={-1} aria-hidden>
                    {p.image && <Image src={getImageUrl(p.image)} alt="" fill priority={priority} sizes="300px" className="object-contain mix-blend-multiply dark:mix-blend-normal hover:scale-[1.03] transition-transform duration-300" />}
                </Link>
                <WishButton p={p} className="absolute left-2 bottom-2" />
            </div>
            <div className="min-w-0 flex-1 pt-1">
                <Link href={href} onClick={() => setTimeout(() => trackSelectItem(p as never), 0)} className="text-[22px] leading-snug text-slate-900 dark:text-white hover:text-sky-800 dark:hover:text-sky-300 line-clamp-2">
                    {name}
                </Link>
                {sub && <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-400 line-clamp-1">{sub}</p>}
                {(p.rating_count || 0) > 0 && <div className="mt-1.5"><Stars rating={rating} count={p.rating_count || 0} /></div>}
                {!!p.reservations_count && <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-400">{p.reservations_count} reserved this batch</p>}
                <div className="mt-2"><Price value={Number(p.price) || 0} old={Number(p.old_price) || 0} /></div>
                <p className={`mt-1 text-[15px] ${line.tone}`}>{line.text}</p>
                <AddToCartPill p={p} className="mt-4 h-11 min-w-[240px] text-[16px]" />
            </div>
        </article>
    );
}

/** Most-reserved products, five across, above the list */
export function PopularStrip() {
    const { data } = usePicks({ ordering: '-reservations_count', limit: '5' });
    const items = (data || []).filter(p => p.image).slice(0, 5) as unknown as ListProduct[];
    if (items.length < 5) return null;
    return (
        <section className="pb-6 mb-2 border-b border-slate-900/10 dark:border-white/10" aria-labelledby="popular-strip">
            <h2 id="popular-strip" className="text-[24px] font-bold text-slate-900 dark:text-white">Shoppers are reserving</h2>
            <p className="text-[15px] text-slate-600 dark:text-slate-400 mb-4">The most reserved items this batch</p>
            <div className="grid grid-cols-5 gap-5">
                {items.map(p => (
                    <div key={p.slug} className="flex flex-col min-w-0">
                        <div className="relative">
                            <Link href={`/products/${p.slug}`} className="block relative aspect-square" tabIndex={-1} aria-hidden>
                                <Image src={getImageUrl(p.image)} alt="" fill sizes="18vw" className="object-cover" />
                            </Link>
                            <WishButton p={p} className="absolute left-1.5 bottom-1.5" />
                        </div>
                        <Link href={`/products/${p.slug}`} className="mt-3 text-[16px] leading-snug text-slate-900 dark:text-white hover:text-sky-800 line-clamp-2">{cleanProductName(p)}</Link>
                        {(p.rating_count || 0) > 0 && <Stars rating={Number(p.rating) || 0} count={p.rating_count || 0} />}
                        {!!p.reservations_count && <p className="text-[14px] text-slate-600 dark:text-slate-400">{p.reservations_count} reserved this batch</p>}
                        <div className="mt-1"><Price value={Number(p.price) || 0} /></div>
                        <div className="mt-auto pt-3"><AddToCartPill p={p} className="w-full h-10" /></div>
                    </div>
                ))}
            </div>
        </section>
    );
}
