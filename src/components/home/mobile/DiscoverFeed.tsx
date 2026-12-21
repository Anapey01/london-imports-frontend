'use client';

/**
 * "Discover products for you": a two-column feed that keeps loading as the
 * shopper scrolls. With no filter it leads with picks from their own
 * activity (viewed, searched, wishlist), then what Ghana is reserving most,
 * with themed collage cards and product videos mixed in. Chips filter by
 * category, sort and price.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ChevronDown, Plus, Check, Loader2, Star, Volume2, VolumeX, ArrowRight } from 'lucide-react';
import { productsAPI } from '@/lib/api';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';
import { useCartStore, type Product } from '@/stores/cartStore';
import { useToast } from '@/components/Toast';
import { trackAddToCart } from '@/lib/analytics';
import type { TileProduct } from './DealTile';
import { usePicks, useSignals } from './personal';
import { cld, PREVIEW, POSTER } from './video';

export interface FeedProduct extends TileProduct {
    old_price?: string | number | null;
    rating?: number;
    rating_count?: number;
    delivery_window_text?: string;
    available_sizes?: string[];
    available_colors?: string[];
}

export interface Collage { id: string; label: string; href: string; color: string; images: string[] }

const PAGE = 12;
const MAX_ITEMS = 48; // then hand over to the shop page, so the sections below are reachable

const CATEGORIES = [
    { slug: 'womens-fashion', name: "Women's fashion" },
    { slug: 'womens-bags-handbags', name: 'Bags & handbags' },
    { slug: 'beauty-personal-care', name: 'Beauty' },
    { slug: 'fragrances', name: 'Perfumes' },
    { slug: 'home-living', name: 'Home & living' },
    { slug: 'kitchen', name: 'Kitchen' },
    { slug: 'home-appliances', name: 'Home appliances' },
    { slug: 'mens-fashion', name: "Men's fashion" },
    { slug: 'electronics', name: 'Electronics' },
    { slug: 'health-wellness', name: 'Health & wellness' },
];
const SORTS = [
    { id: 'value', label: 'Value picks', ordering: 'price' },
    { id: 'best', label: 'Bestsellers', ordering: '-reservations_count' },
    { id: 'new', label: 'New arrivals', ordering: '-created_at' },
];
const PRICES = [
    { id: 'u100', label: 'Under GH₵100', max: '100' },
    { id: '100-300', label: 'GH₵100 – 300', min: '100', max: '300' },
    { id: '300-600', label: 'GH₵300 – 600', min: '300', max: '600' },
    { id: '600+', label: 'GH₵600 and above', min: '600' },
];

type Filter = { sort: string; price: string; category: string };
type Entry =
    | { kind: 'product'; p: FeedProduct; tall: boolean }
    | { kind: 'video'; p: FeedProduct }
    | { kind: 'collage'; c: Collage };

function filterParams(f: Filter) {
    const params: Record<string, string> = {};
    const sort = SORTS.find(s => s.id === f.sort);
    const price = PRICES.find(p => p.id === f.price);
    params.ordering = sort?.ordering || '-reservations_count';
    if (price?.min) params.min_price = price.min;
    if (price?.max) params.max_price = price.max;
    if (f.category) params.category = f.category;
    return params;
}

const money = (v?: string | number | null) => (v ? formatPrice(v).replace(/\.00$/, '') : '');

export default function DiscoverFeed({ initial, collages, videos }: {
    initial: FeedProduct[];
    collages: Collage[];
    videos: FeedProduct[];
}) {
    const [filter, setFilter] = useState<Filter>({ sort: '', price: '', category: '' });
    const filtered = !!(filter.sort || filter.price || filter.category);
    // "For you" only starts paging once the shopper reaches the end of what is already here
    const [wantMore, setWantMore] = useState(false);
    const sentinel = useRef<HTMLDivElement>(null);

    // Personal picks lead the unfiltered feed (same cached requests as "Recommended for you")
    const { viewed, search, viewedCat, wishCat } = useSignals();
    const related = usePicks(viewedCat ? { category: viewedCat.slug } : null);
    const searched = usePicks(search ? { search } : null);
    const wished = usePicks(wishCat ? { category: wishCat.slug } : null);

    const params = useMemo(() => filterParams(filter), [filter]);
    const feed = useInfiniteQuery({
        queryKey: ['discover-feed', params, filtered],
        // Unfiltered: the first 24 most-reserved are already in `initial`, so start at page 3
        initialPageParam: filtered ? 1 : 3,
        queryFn: async ({ pageParam }) => {
            const res = await productsAPI.list({ is_vendor: 'false', limit: String(PAGE), page: String(pageParam), ...params });
            return { results: (res.data?.results || []) as FeedProduct[], next: !!res.data?.next, page: pageParam };
        },
        getNextPageParam: last => (last.next ? last.page + 1 : undefined),
        enabled: filtered || wantMore,
        staleTime: 1000 * 60 * 5,
    });

    const products = useMemo(() => {
        const seen = new Set<string>();
        const viewedSlugs = new Set(viewed.map(p => p.slug));
        const out: FeedProduct[] = [];
        const push = (list: FeedProduct[] = [], skipViewed = false) => {
            for (const p of list) {
                if (!p?.slug || !p.image || seen.has(p.slug)) continue;
                if (skipViewed && viewedSlugs.has(p.slug)) continue;
                seen.add(p.slug);
                out.push(p);
            }
        };
        const loaded = feed.data?.pages.flatMap(pg => pg.results) || [];
        if (filtered) {
            push(loaded);
        } else {
            // Interleave the personal lists, skipping the four each that "Recommended" already shows
            const lists = [related.data, searched.data, wished.data].map(l => (l || []).slice(4) as FeedProduct[]);
            const mixed: FeedProduct[] = [];
            for (let i = 0; i < 8; i++) lists.forEach(l => l[i] && mixed.push(l[i]));
            push(mixed, true);
            push(initial);
            push(loaded);
        }
        return out.slice(0, MAX_ITEMS);
    }, [filtered, feed.data, initial, related.data, searched.data, wished.data, viewed]);

    // Mix collages and videos into the unfiltered feed: one special card after every 6 products
    const entries = useMemo(() => {
        const list: Entry[] = [];
        const specials: Entry[] = [];
        if (!filtered) {
            const vids = videos.filter(v => v.video);
            for (let i = 0; i < Math.max(collages.length, vids.length); i++) {
                if (collages[i]) specials.push({ kind: 'collage', c: collages[i] });
                if (vids[i]) specials.push({ kind: 'video', p: vids[i] });
            }
        }
        products.forEach((p, i) => {
            list.push({ kind: 'product', p, tall: i % 3 === 1 });
            if ((i + 1) % 6 === 0 && specials.length) list.push(specials.shift()!);
        });
        return list;
    }, [products, collages, videos, filtered]);

    // Masonry: each card goes into whichever column is shorter so far
    const columns = useMemo(() => {
        const cols: [Entry[], Entry[]] = [[], []];
        const h = [0, 0];
        for (const e of entries) {
            const est = e.kind === 'collage' ? 1.3 : e.kind === 'video' ? 1.25 + 0.55 : (e.tall ? 1.25 : 1) + 0.55;
            const c = h[0] <= h[1] ? 0 : 1;
            cols[c].push(e);
            h[c] += est;
        }
        return cols;
    }, [entries]);

    const done = products.length >= MAX_ITEMS || (feed.data && !feed.hasNextPage);
    const loading = feed.isFetching;

    // Load the next page as the end of the feed comes into view
    useEffect(() => {
        const el = sentinel.current;
        if (!el || done) return;
        const io = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            if (!filtered && !wantMore) setWantMore(true);
            else if (feed.hasNextPage && !feed.isFetchingNextPage) feed.fetchNextPage();
        }, { rootMargin: '600px 0px' });
        io.observe(el);
        return () => io.disconnect();
    }, [done, filtered, wantMore, feed]);

    const toggle = (key: keyof Filter, value: string) =>
        setFilter(f => ({ ...f, [key]: f[key] === value ? '' : value }));

    const shopHref = '/products' + (filtered ? '?' + new URLSearchParams(params).toString() : '');

    return (
        <section className="md:hidden bg-[#FBF1DC] dark:bg-slate-900 pt-5 pb-6" aria-labelledby="discover-title">
            <h2 id="discover-title" className="px-4 text-[24px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                Discover products for you
            </h2>

            {/* Filters */}
            <div className="mt-3 space-y-2">
                <div className="flex gap-2 overflow-x-auto no-scrollbar px-4">
                    <label className={`relative shrink-0 inline-flex items-center rounded-full border text-[14px] font-medium ${filter.category ? 'bg-slate-950 border-slate-950 text-white' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'}`}>
                        <span className="sr-only">Category</span>
                        <select
                            value={filter.category}
                            onChange={e => setFilter(f => ({ ...f, category: e.target.value }))}
                            className="appearance-none bg-transparent pl-4 pr-8 py-2 outline-none"
                        >
                            <option value="">Categories</option>
                            {CATEGORIES.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 w-4 h-4" />
                    </label>
                    {SORTS.map(({ id, label }) => (
                        <Chip key={id} active={filter.sort === id} onClick={() => toggle('sort', id)}>
                            {label}
                        </Chip>
                    ))}
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar px-4">
                    {PRICES.map(p => (
                        <Chip key={p.id} active={filter.price === p.id} onClick={() => toggle('price', p.id)}>{p.label}</Chip>
                    ))}
                </div>
            </div>

            {/* Two-column feed */}
            <div className="mt-4 px-2.5 grid grid-cols-2 gap-2.5 items-start">
                {columns.map((col, ci) => (
                    <div key={ci} className="flex flex-col gap-2.5 min-w-0">
                        {col.map(e =>
                            e.kind === 'collage' ? <CollageCard key={`c-${e.c.id}`} c={e.c} />
                                : e.kind === 'video' ? <FeedCard key={`v-${e.p.slug}`} p={e.p} video />
                                    : <FeedCard key={e.p.slug} p={e.p} tall={e.tall} />
                        )}
                        {loading && Array.from({ length: 2 }).map((_, i) => <SkeletonCard key={`s-${i}`} tall={(i + ci) % 2 === 0} />)}
                    </div>
                ))}
            </div>

            {!loading && filtered && products.length === 0 && (
                <p className="px-4 py-10 text-center text-[14px] text-slate-600 dark:text-slate-300">
                    Nothing here yet. Try another price or category.
                </p>
            )}

            <div ref={sentinel} aria-hidden className="h-1" />

            {done && products.length > 0 && (
                <div className="px-4 mt-4">
                    <Link href={shopHref} className="flex items-center justify-center gap-2 w-full rounded-full bg-slate-950 text-white text-[14px] font-bold py-3">
                        See more in the shop <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            )}
        </section>
    );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[14px] font-medium whitespace-nowrap ${active ? 'bg-slate-950 border-slate-950 text-white' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'}`}
        >
            {children}
        </button>
    );
}

function FeedCard({ p, tall = false, video = false }: { p: FeedProduct; tall?: boolean; video?: boolean }) {
    const name = cleanProductName(p);
    const href = `/products/${p.slug}`;
    const discount = p.discount_percentage && p.discount_percentage > 0 ? Math.round(p.discount_percentage) : 0;
    const line = p.preorder_status === 'READY_TO_SHIP' ? 'In stock in Ghana'
        : p.reservations_count ? `${p.reservations_count} reserved this batch`
            : p.delivery_window_text ? `Arrives in ${p.delivery_window_text}` : 'Pre-order now';

    return (
        <article className="relative rounded-2xl bg-white dark:bg-slate-800 overflow-hidden">
            <div className={`relative w-full ${video || tall ? 'aspect-[4/5]' : 'aspect-square'} bg-white`}>
                {video && p.video ? (
                    <FeedVideo src={p.video} label={name} href={href} />
                ) : (
                    <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
                        <Image src={getImageUrl(p.image)} alt="" fill sizes="48vw" className="object-contain p-2" />
                    </Link>
                )}
                <AddButton p={p} />
            </div>
            <Link href={href} className="block px-2.5 pt-2 pb-3">
                <h3 className="text-[13px] leading-snug text-slate-900 dark:text-white line-clamp-2">{name}</h3>
                {!!p.rating_count && (
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-slate-600 dark:text-slate-400">
                        {Number(p.rating).toFixed(1)} <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> ({p.rating_count})
                    </p>
                )}
                <p className="mt-1 flex items-baseline flex-wrap gap-x-1.5">
                    {discount > 0 && <span className="text-[15px] text-[#CC0C39]">-{discount}%</span>}
                    <span className="text-[18px] font-semibold text-slate-900 dark:text-white">{money(p.price)}</span>
                    {discount > 0 && p.old_price && <span className="text-[12px] text-slate-500 line-through">{money(p.old_price)}</span>}
                </p>
                <p className={`mt-0.5 text-[12px] italic ${p.preorder_status === 'READY_TO_SHIP' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>{line}</p>
            </Link>
        </article>
    );
}

/** Quick add. Products with sizes or colours open their page so the shopper can choose. */
function AddButton({ p }: { p: FeedProduct }) {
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
            showToast(`Added ${cleanProductName(p)} to basket`, 'success');
            setTimeout(() => trackAddToCart(p), 0);
            setTimeout(() => setState('idle'), 2000);
        } catch {
            setState('idle');
            showToast('Failed to add to basket', 'error');
        }
    };

    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={needsChoice ? `Choose options for ${cleanProductName(p)}` : `Add ${cleanProductName(p)} to basket`}
            className="absolute right-2 bottom-2 z-10 w-9 h-9 rounded-full bg-slate-950 text-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
        >
            {state === 'adding' ? <Loader2 className="w-4 h-4 animate-spin" /> : state === 'done' ? <Check className="w-5 h-5" strokeWidth={2.5} /> : <Plus className="w-5 h-5" strokeWidth={2.5} />}
        </button>
    );
}

/** Muted looping preview that only plays while most of it is on screen. */
function FeedVideo({ src, label, href }: { src: string; label: string; href: string }) {
    const ref = useRef<HTMLVideoElement>(null);
    const [muted, setMuted] = useState(true);
    useEffect(() => {
        const v = ref.current;
        if (!v) return;
        const io = new IntersectionObserver(([e]) => {
            if (e.intersectionRatio >= 0.6) v.play().catch(() => {});
            else v.pause();
        }, { threshold: [0, 0.6] });
        io.observe(v);
        return () => io.disconnect();
    }, []);
    return (
        <>
            <Link href={href} aria-label={label} className="absolute inset-0 bg-slate-900">
                <video
                    ref={ref}
                    src={cld(src, PREVIEW, 'mp4')}
                    poster={cld(src, POSTER, 'jpg')}
                    muted={muted}
                    loop
                    playsInline
                    preload="none"
                    className="w-full h-full object-cover"
                />
            </Link>
            <button
                type="button"
                onClick={() => setMuted(m => !m)}
                aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
                className="absolute right-2 top-2 z-10 w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center"
            >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
        </>
    );
}

function CollageCard({ c }: { c: Collage }) {
    const tilt = ['-rotate-6 left-1 top-0', 'rotate-6 right-1 top-4', 'rotate-0 left-1/2 -translate-x-1/2 top-14'];
    return (
        <Link href={c.href} className="relative block rounded-2xl overflow-hidden p-4 aspect-[4/5.2]" style={{ backgroundColor: c.color }}>
            <p className="text-[22px] font-black leading-[1.05] text-white tracking-tight">{c.label}</p>
            <div className="relative mt-3 h-[58%]">
                {c.images.slice(0, 3).map((img, i) => (
                    <div key={i} className={`absolute w-[62%] aspect-square rounded-xl bg-white p-1.5 shadow-lg ${tilt[i]}`}>
                        <div className="relative w-full h-full rounded-lg overflow-hidden">
                            <Image src={getImageUrl(img)} alt="" fill sizes="30vw" className="object-cover" />
                        </div>
                    </div>
                ))}
            </div>
        </Link>
    );
}

function SkeletonCard({ tall }: { tall: boolean }) {
    return (
        <div className="rounded-2xl bg-white dark:bg-slate-800 overflow-hidden animate-pulse">
            <div className={`${tall ? 'aspect-[4/5]' : 'aspect-square'} bg-slate-200 dark:bg-slate-700`} />
            <div className="p-2.5 space-y-2">
                <div className="h-3 rounded bg-slate-200 dark:bg-slate-700 w-4/5" />
                <div className="h-3 rounded bg-slate-200 dark:bg-slate-700 w-1/2" />
            </div>
        </div>
    );
}
