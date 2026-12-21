import Link from 'next/link';
import Image from 'next/image';
import { getImageUrl } from '@/lib/image';
import { formatPrice } from '@/lib/format';
import type { TileProduct } from './DealTile';

export interface SeasonTheme { label: string; href: string; products: TileProduct[] }

/** "This new year's favourites" around the new year, otherwise "This season's favourites". */
export function seasonTitle(now = new Date()) {
    const m = now.getMonth(), d = now.getDate();
    return (m === 11 && d >= 15) || m === 0 ? "This new year's favourites" : "This season's favourites";
}

export default function SeasonalFavourites({ title, themes }: { title: string; themes: SeasonTheme[] }) {
    const ready = themes.filter(t => t.products.length >= 2);
    if (!ready.length) return null;

    return (
        <section className="md:hidden py-4" aria-labelledby="season-title">
            <h2 id="season-title" className="px-4 text-[22px] font-extrabold text-slate-900 dark:text-white mb-3">{title}</h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4 px-4">
                {ready.map(theme => {
                    const [a, b] = theme.products;
                    const from = Math.min(...theme.products.map(p => Number(p.price) || Infinity));
                    return (
                        <Link key={theme.label} href={theme.href} className="snap-start shrink-0 w-[72vw] group">
                            <div className="bg-gold-glitter relative aspect-[3/2] rounded-2xl overflow-hidden">
                                <ProductCut product={a} className="left-[7%] top-[12%] w-[46%] -rotate-3" />
                                <ProductCut product={b} className="right-[7%] top-[22%] w-[40%] rotate-3" />
                                {Number.isFinite(from) && (
                                    <span className="absolute left-2.5 bottom-2.5 rounded-full bg-slate-950/85 text-white text-[11px] font-semibold px-2.5 py-1">
                                        from {formatPrice(from).replace(/\.00$/, '')}
                                    </span>
                                )}
                            </div>
                            <p className="mt-2 text-center text-[16px] text-slate-900 dark:text-white">{theme.label}</p>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}

function ProductCut({ product, className }: { product: TileProduct; className: string }) {
    return (
        <div className={`absolute aspect-square rounded-xl bg-white shadow-[0_8px_18px_rgba(90,60,0,0.28)] overflow-hidden ${className}`}>
            <Image src={getImageUrl(product.image)} alt="" fill sizes="35vw" className="object-cover" />
        </div>
    );
}
