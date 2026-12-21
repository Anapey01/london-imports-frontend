'use client';

/**
 * Desktop homepage pieces: the hero wall, four-tile category cards,
 * coloured product bands and a category strip. Phones use components/home/mobile.
 */
import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Store } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName } from '@/lib/format';
import { cedis, type RailProduct } from '@/components/shop/ProductRail';
import type { HeroCard } from '@/components/home/mobile/heroCards';

const WRAP = 'max-w-[1600px] mx-auto px-6 xl:px-8';

// ── colour helpers ────────────────────────────────────────────────
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex: string) => {
    const [r, g, b] = rgb(hex).map(v => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const inkFor = (hex: string) => (luminance(hex) < 0.36 ? '#ffffff' : '#0f172a');

/** A row that scrolls sideways, with arrow buttons at the ends. */
function Scroller({ children, className = '', label }: { children: ReactNode; className?: string; label: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const go = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
    const arrow = 'absolute top-1/2 -translate-y-1/2 z-10 w-11 h-24 flex items-center justify-center bg-white/95 dark:bg-slate-900/95 shadow-md border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-white cursor-pointer';
    return (
        <div className="relative group/scroller">
            <button type="button" aria-label={`Scroll ${label} back`} onClick={() => go(-1)} className={`${arrow} left-0 rounded-r-lg opacity-0 group-hover/scroller:opacity-100 focus:opacity-100 transition-opacity`}>
                <ChevronLeft className="w-7 h-7" strokeWidth={1.5} />
            </button>
            <div ref={ref} className={`flex overflow-x-auto no-scrollbar scroll-smooth ${className}`}>{children}</div>
            <button type="button" aria-label={`Scroll ${label} forward`} onClick={() => go(1)} className={`${arrow} right-0 rounded-l-lg`}>
                <ChevronRight className="w-7 h-7" strokeWidth={1.5} />
            </button>
        </div>
    );
}

// ── hero wall ─────────────────────────────────────────────────────
const cardImages = (c: HeroCard) => (c.kind === 'grid' ? c.tiles.map(t => t.image) : c.kind === 'spotlight' ? [c.image] : []);
const cardSubtitle = (c: HeroCard) => ('subtitle' in c ? c.subtitle : undefined);

function HeroArt({ card, sizes, many = false }: { card: HeroCard; sizes: string; many?: boolean }) {
    const images = cardImages(card);
    if (!images.length) {
        return (
            <div className="absolute inset-x-0 bottom-0 top-1/3 flex items-center justify-center">
                <span className="w-28 h-28 rounded-full bg-white/15 flex items-center justify-center"><Store className="w-14 h-14" strokeWidth={1.4} /></span>
            </div>
        );
    }
    if (many && images.length >= 4) {
        return (
            <div className="absolute inset-x-5 bottom-5 top-[38%] grid grid-cols-2 gap-3">
                {images.slice(0, 4).map((src, i) => (
                    <div key={i} className="relative rounded-xl bg-white overflow-hidden">
                        <Image src={getImageUrl(src)} alt="" fill sizes="12vw" className="object-contain p-2" />
                    </div>
                ))}
            </div>
        );
    }
    return (
        <div className="absolute inset-x-5 bottom-5 top-[42%] rounded-xl bg-white overflow-hidden">
            <Image src={getImageUrl(images[0])} alt="" fill sizes={sizes} className="object-contain p-3" />
        </div>
    );
}

export function DesktopHero({ cards }: { cards: HeroCard[] }) {
    if (!cards.length) return null;
    const [lead, ...rest] = cards;
    const tall = rest.slice(0, 8);
    const small = rest.slice(8);
    const card = (c: HeroCard) => ({ backgroundColor: c.color, color: inkFor(c.color) });
    return (
        <section className={`${WRAP} pt-5`} aria-label="Featured">
            <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,3fr)] gap-4">
                <Link href={lead.href} className="relative rounded-2xl overflow-hidden min-h-[620px] hover:brightness-[1.02] transition" style={card(lead)}>
                    <div className="p-6">
                        <h2 className="text-inherit text-[44px] leading-[1.02] font-black tracking-tight">{lead.title}</h2>
                        {cardSubtitle(lead) && <p className="mt-3 text-[20px] opacity-90 line-clamp-2">{cardSubtitle(lead)}</p>}
                    </div>
                    <HeroArt card={lead} sizes="25vw" many />
                </Link>
                <div className="min-w-0 flex flex-col gap-4">
                    <Scroller label="featured" className="gap-4">
                        {tall.map(c => (
                            <Link key={c.id} href={c.href} className="relative shrink-0 w-[260px] h-[400px] rounded-2xl overflow-hidden hover:brightness-[1.02] transition" style={card(c)}>
                                <div className="p-5">
                                    <h3 className="text-inherit text-[27px] leading-[1.08] font-black tracking-tight line-clamp-3">{c.title}</h3>
                                    {cardSubtitle(c) && <p className="mt-2 text-[15px] opacity-90 line-clamp-2">{cardSubtitle(c)}</p>}
                                </div>
                                <HeroArt card={c} sizes="260px" />
                            </Link>
                        ))}
                    </Scroller>
                    {small.length > 0 && (
                        <Scroller label="more featured" className="gap-4">
                            {small.map(c => (
                                <Link key={c.id} href={c.href} className="relative shrink-0 w-[200px] h-[200px] rounded-2xl overflow-hidden hover:brightness-[1.02] transition" style={card(c)}>
                                    <h3 className="text-inherit p-4 text-[18px] leading-tight font-black tracking-tight line-clamp-2">{c.title}</h3>
                                    <div className="absolute inset-x-4 bottom-4 top-[45%] rounded-lg bg-white overflow-hidden">
                                        {cardImages(c)[0]
                                            ? <Image src={getImageUrl(cardImages(c)[0])} alt="" fill sizes="200px" className="object-contain p-1.5" />
                                            : <Store className="absolute inset-0 m-auto w-9 h-9 text-slate-700" strokeWidth={1.4} />}
                                    </div>
                                </Link>
                            ))}
                        </Scroller>
                    )}
                </div>
            </div>
        </section>
    );
}

// ── four-tile cards ───────────────────────────────────────────────
export interface QuadCardData {
    title: string;
    href: string;
    /** Soft colour behind the photos */
    tone: string;
    products: { slug: string; image?: string; name?: string; display_name?: string; short_name?: string }[];
}

export function QuadCards({ cards }: { cards: QuadCardData[] }) {
    // Cards without four photos are skipped; the row takes the next ones instead
    const shown = cards.filter(c => c.products.length >= 4).slice(0, 4);
    if (!shown.length) return null;
    return (
        <section className={`${WRAP} pt-5`}>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {shown.map(c => (
                    <div key={c.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 pb-5">
                        <Link href={c.href} className="flex items-center justify-between gap-3 mb-3 group">
                            <h2 className="text-[22px] leading-tight font-black tracking-tight text-slate-900 dark:text-white group-hover:underline">{c.title}</h2>
                            <ChevronRight className="w-6 h-6 shrink-0 text-slate-900 dark:text-white" strokeWidth={1.8} />
                        </Link>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                            {c.products.slice(0, 4).map(p => (
                                <Link key={p.slug} href={`/products/${p.slug}`} className="group block min-w-0">
                                    <div className="relative aspect-square rounded-xl overflow-hidden" style={{ backgroundColor: c.tone }}>
                                        {p.image && <Image src={getImageUrl(p.image)} alt="" fill sizes="(min-width:1024px) 11vw, 22vw" className="object-contain p-3 mix-blend-multiply group-hover:scale-[1.04] transition-transform duration-300" />}
                                    </div>
                                    <p className="mt-1.5 text-[14px] text-slate-800 dark:text-slate-200 truncate">{cleanProductName(p)}</p>
                                </Link>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

// ── coloured product band ─────────────────────────────────────────
function BigPrice({ value }: { value: number }) {
    const [whole, pesewas] = value.toFixed(2).split('.');
    return (
        <span className="inline-flex items-start text-slate-900 dark:text-white leading-none">
            <span className="text-[12px] mt-[3px] mr-0.5">GH₵</span>
            <span className="text-[26px] font-medium">{Number(whole).toLocaleString()}</span>
            {pesewas !== '00' && <span className="text-[12px] mt-[3px] ml-0.5">{pesewas}</span>}
        </span>
    );
}

export function DealBand({ title, href, color, products }: { title: string; href: string; color: string; products: RailProduct[] }) {
    if (products.length < 4) return null;
    return (
        <section className="mt-5" style={{ backgroundColor: color }}>
            <div className={`${WRAP} py-5`}>
                <Link href={href} className="inline-flex items-center gap-2 mb-3 group">
                    <h2 className="text-[26px] font-black tracking-tight text-slate-900 group-hover:underline">{title}</h2>
                    <ChevronRight className="w-6 h-6 text-slate-900" strokeWidth={1.8} />
                </Link>
                <Scroller label={title} className="gap-3">
                    {products.map(p => {
                        const price = Number(p.price) || 0;
                        const old = Number(p.old_price) || 0;
                        return (
                            <Link key={p.slug} href={`/products/${p.slug}`} className="shrink-0 w-[200px] rounded-xl bg-white dark:bg-slate-900 p-3 group">
                                <div className="relative aspect-square">
                                    {p.image && <Image src={getImageUrl(p.image)} alt="" fill sizes="200px" className="object-contain group-hover:scale-[1.04] transition-transform duration-300" />}
                                </div>
                                <p className="mt-2 text-[14px] text-slate-800 dark:text-slate-200 truncate">{cleanProductName(p)}</p>
                                <p className="mt-1 flex items-baseline gap-2 flex-wrap">
                                    <BigPrice value={price} />
                                    {old > price && <span className="text-[13px] text-slate-500 line-through">{cedis(old)}</span>}
                                </p>
                            </Link>
                        );
                    })}
                </Scroller>
            </div>
        </section>
    );
}

// ── category strip ────────────────────────────────────────────────
export function CategoryStrip({ title, tiles }: { title: string; tiles: { label: string; href: string; image: string }[] }) {
    if (tiles.length < 4) return null;
    return (
        <section className={`${WRAP} pt-8`}>
            <h2 className="text-[24px] font-bold tracking-tight text-slate-900 dark:text-white mb-3">{title}</h2>
            <Scroller label={title} className="gap-4">
                {[{ label: 'Shop all', href: '/products', image: tiles[0].image }, ...tiles.slice(1)].map((t, i) => (
                    <Link key={t.label} href={t.href} className={`shrink-0 w-[230px] rounded-xl overflow-hidden bg-[#E9F7FD] dark:bg-slate-900 group ${i === 0 ? 'ring-2 ring-sky-700' : ''}`}>
                        <div className="relative h-[180px]">
                            <Image src={getImageUrl(t.image)} alt="" fill sizes="230px" className="object-contain p-4 mix-blend-multiply group-hover:scale-[1.04] transition-transform duration-300" />
                        </div>
                        <p className="py-2.5 text-center text-[17px] font-medium text-slate-900 dark:text-white bg-slate-100/80 dark:bg-slate-800">{t.label}</p>
                    </Link>
                ))}
            </Scroller>
        </section>
    );
}
