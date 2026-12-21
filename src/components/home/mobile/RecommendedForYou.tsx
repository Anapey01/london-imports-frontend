'use client';

/**
 * "Recommended for you": cards built from this shopper's own activity on
 * the platform (recently viewed, recent searches, wishlist), all kept in the
 * browser. New visitors see the popular cards passed in from the server.
 */
import { useMemo } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import DealTile, { type TileProduct } from './DealTile';
import { usePicks, useSignals } from './personal';

export interface RecCard { id: string; title: string; href: string; products: TileProduct[] }

export default function RecommendedForYou({ fallback }: { fallback: RecCard[] }) {
    const { viewed, search, viewedCat, wishCat } = useSignals();
    const related = usePicks(viewedCat ? { category: viewedCat.slug } : null);
    const searched = usePicks(search ? { search } : null);
    const wished = usePicks(wishCat ? { category: wishCat.slug } : null);

    const personal = useMemo(() => {
        const seen = new Set(viewed.map(p => p.slug));
        const pick = (list: TileProduct[] = []) => {
            const out: TileProduct[] = [];
            for (const p of list) {
                if (!p?.slug || !p.image || seen.has(p.slug)) continue;
                seen.add(p.slug);
                out.push(p);
                if (out.length === 4) break;
            }
            return out;
        };
        const cards: RecCard[] = [];
        const add = (id: string, title: string, href: string, products: TileProduct[]) => {
            if (products.length === 4) cards.push({ id, title, href, products });
        };
        if (viewedCat) add('related', 'Related to items you viewed', `/products?category=${viewedCat.slug}`, pick(related.data));
        if (search) add('searched', `Because you searched “${search}”`, `/products?search=${encodeURIComponent(search)}`, pick(searched.data));
        if (wishCat) add('wishlist', 'Inspired by your wishlist', `/products?category=${wishCat.slug}`, pick(wished.data));
        if (viewed.length >= 4) {
            cards.push({ id: 'again', title: 'Pick up where you left off', href: '/products', products: viewed.slice(0, 4) });
        }
        return cards;
    }, [viewed, search, viewedCat, wishCat, related.data, searched.data, wished.data]);

    const cards = [...personal, ...fallback].slice(0, 5);
    if (!cards.length) return null;

    return (
        <section className="md:hidden py-4" aria-labelledby="rec-title">
            <h2 id="rec-title" className="px-4 text-[20px] font-bold text-slate-900 dark:text-white mb-3">
                {personal.length ? 'Recommended for you' : 'Popular picks for you'}
            </h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4 px-4">
                {cards.map(card => (
                    <div key={card.id} className="snap-start shrink-0 w-[80vw] rounded-2xl border border-slate-300/70 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                        <Link href={card.href} className="flex items-center justify-between gap-2 px-1 mb-2.5">
                            <h3 className="text-[17px] font-bold text-slate-900 dark:text-white line-clamp-1">{card.title}</h3>
                            <ChevronRight className="w-5 h-5 shrink-0 text-slate-900 dark:text-white" />
                        </Link>
                        <div className="grid grid-cols-2 gap-2.5">
                            {card.products.map(p => <DealTile key={p.slug} product={p} />)}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
