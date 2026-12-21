/**
 * Builds the mobile homepage hero cards from data the homepage already fetches.
 * Runs on the server; the result is plain JSON passed to MobileHomeHero.
 */
import { cleanProductName } from '@/lib/format';

export interface HeroProduct {
    id: string | number;
    slug: string;
    name?: string;
    display_name?: string;
    short_name?: string;
    image?: string;
    price?: string | number;
    discount_percentage?: number;
    reservations_count?: number;
}

export interface HeroTile {
    slug: string;
    image: string;
    name: string;
    badge?: string;
}

export type HeroCard =
    | { kind: 'grid'; id: string; color: string; href: string; title: string; subtitle?: string; tiles: HeroTile[] }
    | { kind: 'spotlight'; id: string; color: string; href: string; title: string; subtitle: string; image: string; badge?: string }
    | { kind: 'market'; id: string; color: string; href: string; title: string; subtitle: string };

/** Card colours, in display order. The first one is also the CSS default (see globals.css). */
export const HERO_PALETTE = ['#E8D5BC', '#D81B72', '#0B5D43', '#D7C6F4', '#BFE0F5', '#F7C948', '#F4A28C'];

interface Collection { id: string | number; name: string; products: HeroProduct[] }

interface Sources {
    ready: HeroProduct[];
    trending: HeroProduct[];
    newest: HeroProduct[];
    featured: HeroProduct[];
    collections: Collection[];
    /** Category shelves, each becomes a card of four */
    categories: { slug: string; title: string; products: HeroProduct[] }[];
    under100: HeroProduct[];
    steals: HeroProduct[];
    marketUrl: string;
}

/** Most cards the carousel shows */
const MAX_CARDS = 19;

// No badges on the photos: the cards stay clean
const tile = (p: HeroProduct): HeroTile => ({
    slug: p.slug,
    image: p.image || '',
    name: cleanProductName(p),
});

export function buildHeroCards(s: Sources): HeroCard[] {
    const used = new Set<string>();
    const fresh = (list: HeroProduct[], n: number) => {
        const out: HeroProduct[] = [];
        for (const p of list || []) {
            if (!p?.slug || !p.image || used.has(p.slug)) continue;
            used.add(p.slug);
            out.push(p);
            if (out.length === n) break;
        }
        return out;
    };

    type Uncoloured = HeroCard extends infer C ? (C extends HeroCard ? Omit<C, 'color'> : never) : never;
    const cards: Uncoloured[] = [];

    const ready = fresh(s.ready, 4);
    if (ready.length === 4) {
        cards.push({
            kind: 'grid', id: 'ready', href: '/products?status=READY_TO_SHIP',
            title: 'Ready to ship in Ghana', subtitle: 'In stock. No waiting for a batch.',
            tiles: ready.map(p => tile(p)),
        });
    }

    const [newest] = fresh(s.newest, 1);
    if (newest) {
        cards.push({
            kind: 'spotlight', id: 'newest', href: `/products/${newest.slug}`,
            title: 'Just landed from China', subtitle: cleanProductName(newest),
            image: newest.image!,
        });
    }

    for (const c of s.collections || []) {
        const items = fresh(c.products, 4);
        if (items.length < 4) continue;
        cards.push({
            kind: 'grid', id: `collection-${c.id}`, href: '/products',
            title: c.name, tiles: items.map(p => tile(p)),
        });
    }

    const trending = fresh(s.trending, 4);
    if (trending.length === 4) {
        cards.push({
            kind: 'grid', id: 'trending', href: '/products?ordering=-reservations_count',
            title: 'Everyone is pre-ordering', subtitle: 'The most reserved this batch',
            tiles: trending.map(p => tile(p)),
        });
    }

    cards.push({
        kind: 'market', id: 'market', href: s.marketUrl,
        title: 'Need it today?', subtitle: 'Shop verified sellers in Ghana. Same-day dispatch.',
    });

    const [pick] = fresh(s.featured, 1);
    if (pick) {
        cards.push({
            kind: 'spotlight', id: 'pick', href: `/products/${pick.slug}`,
            title: 'Our pick this week', subtitle: cleanProductName(pick),
            image: pick.image!,
        });
    }

    // Then a card for each category shelf, with more spotlights and deals mixed in
    const extras: Uncoloured[] = [];
    for (const c of s.categories || []) {
        const items = fresh(c.products, 4);
        if (items.length === 4) extras.push({ kind: 'grid', id: `cat-${c.slug}`, href: `/products?category=${c.slug}`, title: c.title, tiles: items.map(p => tile(p)) });
    }
    const cheap = fresh(s.under100, 4);
    if (cheap.length === 4) extras.splice(2, 0, { kind: 'grid', id: 'under-100', href: '/products?max_price=100', title: 'Under GH₵100', subtitle: 'Small prices, straight from China', tiles: cheap.map(p => tile(p)) });
    const moreNew = fresh(s.newest, 4);
    if (moreNew.length === 4) extras.splice(5, 0, { kind: 'grid', id: 'new-week', href: '/products?ordering=-created_at', title: 'New this week', tiles: moreNew.map(p => tile(p)) });
    const steals = fresh(s.steals, 4);
    if (steals.length === 4) extras.splice(7, 0, { kind: 'grid', id: 'steals', href: '/products?category=womens-fashion&max_price=150', title: 'Fashion under GH₵150', tiles: steals.map(p => tile(p)) });
    const moreTrending = fresh(s.trending, 4);
    if (moreTrending.length === 4) extras.push({ kind: 'grid', id: 'trending-2', href: '/products?ordering=-reservations_count', title: 'More shoppers are reserving', tiles: moreTrending.map(p => tile(p)) });
    const spotTitles = ['Shoppers love this', 'Worth a look', 'Picked for Ghana', 'Back in the batch', 'Fresh off the plane'];
    for (const [i, p] of [...fresh(s.featured, 3), ...fresh(s.trending, 1), ...fresh(s.newest, 1)].entries()) {
        extras.splice(1 + i * 4, 0, { kind: 'spotlight', id: `pick-${p.slug}`, href: `/products/${p.slug}`, title: spotTitles[i], subtitle: cleanProductName(p), image: p.image! });
    }
    cards.push(...extras);

    return cards.slice(0, MAX_CARDS).map((c, i) => ({ ...c, color: HERO_PALETTE[i % HERO_PALETTE.length] }) as HeroCard);
}
