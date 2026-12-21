'use client';

/**
 * Mobile homepage hero: category shortcuts plus a swipeable card carousel.
 * As the carousel moves, the page tint (this block and the sticky navbar)
 * blends between the colours of the neighbouring cards.
 * The navbar picks the tint up from --home-tint / --home-ink (see globals.css).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
    Heart, Shirt, ShoppingBag, Brush, SprayCan, Footprints, Sofa, CookingPot,
    Microwave, Headphones, PackageCheck, MapPin, Pause, Play, Store, ArrowRight,
} from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import type { HeroCard, HeroTile } from './heroCards';

const SHORTCUTS = [
    { label: 'For you', href: '/', icon: Heart },
    { label: 'In stock', href: '/products?status=READY_TO_SHIP', icon: PackageCheck },
    { label: 'Fashion', href: '/products?category=womens-fashion', icon: Shirt },
    { label: 'Bags', href: '/products?category=womens-bags-handbags', icon: ShoppingBag },
    { label: 'Beauty', href: '/products?category=beauty-personal-care', icon: Brush },
    { label: 'Perfumes', href: '/products?category=fragrances', icon: SprayCan },
    { label: 'Shoes', href: '/products?category=womens-shoes', icon: Footprints },
    { label: 'Home', href: '/products?category=home-living', icon: Sofa },
    { label: 'Kitchen', href: '/products?category=kitchen', icon: CookingPot },
    { label: 'Appliances', href: '/products?category=home-appliances', icon: Microwave },
    { label: 'Electronics', href: '/products?category=electronics', icon: Headphones },
];

const AUTOPLAY_MS = 5000;
const TOUCH_HOLD_MS = 8000;

// ── colour helpers ────────────────────────────────────────────────
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, t: number) => {
    const A = rgb(a), B = rgb(b);
    return toHex(A.map((v, i) => v + (B[i] - v) * t));
};
const luminance = (hex: string) => {
    const [r, g, b] = rgb(hex).map(v => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const inkFor = (hex: string) => (luminance(hex) < 0.36 ? '#ffffff' : '#0f172a');
/** The page behind the cards is a softer version of the card colour. */
const tintOf = (card: string) => mix(card, '#ffffff', 0.35);

export default function MobileHomeHero({ cards }: { cards: HeroCard[] }) {
    const rootRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const activeRef = useRef(0);
    const holdUntil = useRef(0);
    const visible = useRef(true);
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);

    const tints = useMemo(() => cards.map(c => tintOf(c.color)), [cards]);

    const paint = useCallback((pos: number) => {
        if (!tints.length) return;
        const i = Math.max(0, Math.min(Math.floor(pos), tints.length - 1));
        const t = Math.max(0, Math.min(pos - i, 1));
        const colour = mix(tints[i], tints[Math.min(i + 1, tints.length - 1)], t);
        const root = document.documentElement;
        root.style.setProperty('--home-tint', colour);
        root.style.setProperty('--home-ink', inkFor(colour));
        // Browser / Android app status bar follows the tint in light mode
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta && visible.current && !root.classList.contains('dark')) meta.setAttribute('content', colour);
    }, [tints]);

    const step = () => {
        const track = trackRef.current;
        const [a, b] = track ? Array.from(track.children) as HTMLElement[] : [];
        return a && b ? b.offsetLeft - a.offsetLeft : track?.clientWidth || 1;
    };

    // Scroll → colour + active dot
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        let frame = 0;
        const onScroll = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const pos = track.scrollLeft / step();
                paint(pos);
                const idx = Math.round(pos);
                if (idx !== activeRef.current) {
                    activeRef.current = idx;
                    setActive(idx);
                }
            });
        };
        paint(0);
        track.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            track.removeEventListener('scroll', onScroll);
        };
    }, [paint]);

    // Hand the navbar back its normal colour once the hero scrolls away, and on unmount
    useEffect(() => {
        const el = rootRef.current;
        if (!el) return;
        const meta = document.querySelector('meta[name="theme-color"]');
        const io = new IntersectionObserver(([entry]) => {
            visible.current = entry.isIntersecting;
            el.dataset.homeHero = entry.isIntersecting ? 'on' : 'off';
            if (!entry.isIntersecting) meta?.setAttribute('content', '#ffffff');
            else paint(activeRef.current);
        }, { rootMargin: '-64px 0px 0px 0px' });
        io.observe(el);
        return () => {
            io.disconnect();
            meta?.setAttribute('content', '#ffffff');
        };
    }, [paint]);

    // Autoplay (off for reduced motion)
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
    }, []);
    useEffect(() => {
        if (paused || cards.length < 2) return;
        const id = setInterval(() => {
            if (!visible.current || document.hidden || Date.now() < holdUntil.current) return;
            const next = (activeRef.current + 1) % cards.length;
            trackRef.current?.scrollTo({ left: next * step(), behavior: 'smooth' });
        }, AUTOPLAY_MS);
        return () => clearInterval(id);
    }, [paused, cards.length]);

    if (!cards.length) return null;

    return (
        <section
            ref={rootRef}
            data-home-hero="on"
            aria-label="Featured"
            className="md:hidden relative bg-(--home-tint) dark:bg-[color-mix(in_srgb,var(--home-tint)_22%,#020617)] text-(--home-ink) dark:text-white"
        >
            <h1 className="sr-only">London&apos;s Imports - Shop from China, delivered in Ghana</h1>

            {/* Delivery line */}
            <div className="px-4 pt-1 pb-2">
                <div className="flex items-center gap-2 rounded-full bg-white/35 dark:bg-white/10 pl-3 pr-1 py-1">
                    <MapPin className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <p className="flex-1 min-w-0 truncate text-[13px] font-medium">
                        Delivering to <span className="font-bold">Accra &amp; all of Ghana</span>
                    </p>
                    <Link href="/track" className="shrink-0 rounded-full bg-slate-950 text-white text-[12px] font-semibold px-4 py-1.5">
                        Track order
                    </Link>
                </div>
            </div>

            {/* Category shortcuts */}
            <nav aria-label="Shop by category" className="flex gap-1 overflow-x-auto no-scrollbar px-2 pb-3">
                {SHORTCUTS.map(({ label, href, icon: Icon }, i) => (
                    <Link key={label} href={href} className="flex flex-col items-center shrink-0 w-[68px] pt-1 group">
                        <Icon className="w-6 h-6" strokeWidth={1.5} />
                        <span className={`mt-1 text-[12px] leading-tight ${i === 0 ? 'font-bold' : 'font-medium opacity-90'}`}>{label}</span>
                        <span className={`mt-1 h-[3px] w-10 rounded-full ${i === 0 ? 'bg-current' : 'bg-transparent'}`} />
                    </Link>
                ))}
            </nav>

            {/* Card carousel */}
            <div
                ref={trackRef}
                className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-pl-4 pl-4 pr-[34vw] pb-2"
                onTouchStart={() => { holdUntil.current = Date.now() + TOUCH_HOLD_MS; }}
            >
                {cards.map((card, i) => (
                    <div key={card.id} className="relative snap-start shrink-0 w-[62vw] h-[98vw] max-h-[540px] rounded-[22px] overflow-hidden shadow-[0_6px_24px_rgba(0,0,0,0.12)]" style={{ backgroundColor: card.color, color: inkFor(card.color) }}>
                        <CardBody card={card} priority={i === 0} />
                        {i === active && cards.length > 1 && (
                            <button
                                type="button"
                                onClick={() => setPaused(p => !p)}
                                aria-label={paused ? 'Play carousel' : 'Pause carousel'}
                                className="absolute left-3 bottom-3 z-10 w-9 h-9 rounded-full bg-slate-950/85 text-white flex items-center justify-center"
                            >
                                {paused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {/* Soft hand-off from the tint to the page; the next row of cards sits over it */}
            <div aria-hidden className="h-20 bg-gradient-to-b from-transparent to-surface dark:to-slate-950" />
        </section>
    );
}

function CardBody({ card, priority }: { card: HeroCard; priority: boolean }) {
    switch (card.kind) {
        case 'grid':
            return (
                <div className="flex flex-col h-full p-4">
                    <Link href={card.href}>
                        <p className="text-[25px] font-black leading-[1.05] tracking-tight">{card.title}</p>
                        {card.subtitle && <p className="text-[13px] font-medium mt-1 opacity-90 line-clamp-1">{card.subtitle}</p>}
                    </Link>
                    <div className="grid grid-cols-2 gap-2.5 mt-3 flex-1 min-h-0 pb-11">
                        {card.tiles.map(t => <Tile key={t.slug} tile={t} />)}
                    </div>
                </div>
            );

        case 'spotlight':
            return (
                <Link href={card.href} className="flex flex-col h-full p-4">
                    <p className="text-[27px] font-black leading-[1.02] tracking-tight">{card.title}</p>
                    <p className="text-[13px] font-medium mt-1.5 opacity-90 line-clamp-2">{card.subtitle}</p>
                    <div className="relative flex-1 mt-3 rounded-2xl bg-white overflow-hidden">
                        <Image src={getImageUrl(card.image)} alt="" fill sizes="60vw" priority={priority} className="object-contain p-3" />
                        {card.badge && <Badge text={card.badge} className="absolute right-2 bottom-2" />}
                    </div>
                    <div className="h-11" />
                </Link>
            );

        case 'market':
            return (
                <Link href={card.href} className="flex flex-col h-full p-4">
                    <p className="text-[30px] font-black leading-[1.02] tracking-tight">{card.title}</p>
                    <p className="text-[14px] font-medium mt-2 opacity-90">{card.subtitle}</p>
                    <div className="flex-1 flex items-center justify-center">
                        <div className="w-32 h-32 rounded-full bg-white/15 flex items-center justify-center">
                            <Store className="w-16 h-16" strokeWidth={1.25} />
                        </div>
                    </div>
                    <span className="self-end inline-flex items-center gap-1.5 rounded-full bg-white text-slate-950 text-[13px] font-bold px-4 py-2">
                        Local Market <ArrowRight className="w-4 h-4" />
                    </span>
                </Link>
            );
    }
}

function Tile({ tile }: { tile: HeroTile }) {
    return (
        <Link href={`/products/${tile.slug}`} className="relative rounded-xl bg-white overflow-hidden min-h-0">
            <Image src={getImageUrl(tile.image)} alt={tile.name} fill sizes="30vw" className="object-contain p-1.5" />
            {tile.badge && <Badge text={tile.badge} className="absolute left-1.5 bottom-1.5" small />}
        </Link>
    );
}

function Badge({ text, className = '', small = false }: { text: string; className?: string; small?: boolean }) {
    const tone = text.includes('%') ? 'bg-[#CC0C39]' : text === 'In stock' ? 'bg-emerald-700' : 'bg-slate-950';
    return (
        <span className={`${className} ${tone} text-white font-bold rounded-md ${small ? 'text-[10px] px-1.5 py-0.5' : 'text-[12px] px-2 py-1'}`}>
            {text}
        </span>
    );
}
