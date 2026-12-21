/**
 * The closing sections of the mobile homepage: a 3×3 price-led grid,
 * category tiles, and a bold colour block. Server-rendered from data the
 * homepage already has.
 */
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';
import type { TileProduct } from './DealTile';

function Heading({ title, href, light = false }: { title: string; href: string; light?: boolean }) {
    const tone = light ? 'text-white' : 'text-slate-900 dark:text-white';
    return (
        <Link href={href} className="flex items-center justify-between gap-3 px-4 mb-3">
            <h2 className={`text-[20px] font-bold leading-tight ${tone}`}>{title}</h2>
            <ChevronRight className={`w-5 h-5 shrink-0 ${tone}`} />
        </Link>
    );
}

const Tile = ({ p, sizes, pad = 'p-2' }: { p: TileProduct; sizes: string; pad?: string }) => (
    <div className="relative aspect-square rounded-xl bg-[#F4F4F5] dark:bg-slate-800 overflow-hidden">
        <Image src={getImageUrl(p.image)} alt={cleanProductName(p)} fill sizes={sizes} className={`object-contain ${pad} mix-blend-multiply dark:mix-blend-normal`} />
    </div>
);

/** e.g. "Style steals under GH₵150": nine products, image only. */
export function PriceGrid({ title, href, products }: { title: string; href: string; products: TileProduct[] }) {
    if (products.length < 6) return null;
    const items = products.slice(0, products.length >= 9 ? 9 : 6);
    return (
        <section className="md:hidden bg-white dark:bg-slate-950 py-5">
            <Heading title={title} href={href} />
            <div className="grid grid-cols-3 gap-2.5 px-4">
                {items.map(p => (
                    <Link key={p.slug} href={`/products/${p.slug}`}><Tile p={p} sizes="31vw" /></Link>
                ))}
            </div>
        </section>
    );
}

export interface CategoryTile { label: string; href: string; image: string }

/** Two-column category tiles with the name underneath. */
export function ExploreCategories({ tiles }: { tiles: CategoryTile[] }) {
    if (tiles.length < 4) return null;
    return (
        <section className="md:hidden bg-white dark:bg-slate-950 py-5">
            <Heading title="Explore more categories" href="/products" />
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-4 px-4">
                {tiles.slice(0, tiles.length >= 6 ? 6 : 4).map(t => (
                    <Link key={t.href} href={t.href} className="min-w-0">
                        <div className="relative aspect-square rounded-xl bg-[#F4F4F5] dark:bg-slate-800 overflow-hidden">
                            <Image src={getImageUrl(t.image)} alt="" fill sizes="46vw" className="object-contain p-3 mix-blend-multiply dark:mix-blend-normal" />
                        </div>
                        <p className="mt-1.5 text-[14px] text-slate-900 dark:text-white truncate">{t.label}</p>
                    </Link>
                ))}
            </div>
        </section>
    );
}

/** A full-bleed colour block with four products, names and prices. */
export function ColourBlock({ title, href, color, products }: { title: string; href: string; color: string; products: TileProduct[] }) {
    if (products.length < 4) return null;
    return (
        <section className="md:hidden py-4" style={{ backgroundColor: color }}>
            <Heading title={title} href={href} light />
            <div className="mx-3 rounded-xl bg-white dark:bg-slate-900 p-3 grid grid-cols-2 gap-x-3 gap-y-4">
                {products.slice(0, 4).map(p => (
                    <Link key={p.slug} href={`/products/${p.slug}`} className="min-w-0">
                        <div className="relative aspect-square">
                            <Image src={getImageUrl(p.image)} alt="" fill sizes="44vw" className="object-contain" />
                        </div>
                        <p className="mt-2 text-[13px] text-slate-900 dark:text-white truncate">{cleanProductName(p)}</p>
                        <p className="text-[16px] font-semibold text-slate-900 dark:text-white">{p.price ? formatPrice(p.price).replace(/\.00$/, '') : ''}</p>
                    </Link>
                ))}
            </div>
        </section>
    );
}
