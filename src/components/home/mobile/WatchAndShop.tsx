'use client';

/**
 * "Watch & shop": swipeable product videos. Only the centred video plays
 * (muted, looping 15s preview); the strip beneath shows every product with a
 * video and highlights the one playing. Tap a product to jump to its video.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Volume2, VolumeX } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';
import type { TileProduct } from './DealTile';

import { cld, PREVIEW, POSTER } from './video';

export default function WatchAndShop({ products }: { products: TileProduct[] }) {
    const items = products.filter(p => p.video);
    const trackRef = useRef<HTMLDivElement>(null);
    const stripRef = useRef<HTMLDivElement>(null);
    const videos = useRef<(HTMLVideoElement | null)[]>([]);
    const [active, setActive] = useState(0);
    const [muted, setMuted] = useState(true);
    const [onScreen, setOnScreen] = useState(false);

    // Which card is centred?
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const io = new IntersectionObserver(entries => {
            for (const e of entries) {
                if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
            }
        }, { root: track, threshold: 0.6 });
        Array.from(track.children).forEach(c => io.observe(c));
        return () => io.disconnect();
    }, [items.length]);

    // Is the section on screen at all?
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.35 });
        io.observe(track);
        return () => io.disconnect();
    }, []);

    // Play only the active video, and only while visible
    useEffect(() => {
        videos.current.forEach((v, i) => {
            if (!v) return;
            if (i === active && onScreen) {
                v.play().catch(() => { /* autoplay refused; poster stays */ });
            } else {
                v.pause();
            }
        });
    }, [active, onScreen]);

    // Keep the highlighted product in view in the strip
    useEffect(() => {
        const el = stripRef.current?.children[active] as HTMLElement | undefined;
        el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }, [active]);

    const goTo = (i: number) => {
        const card = trackRef.current?.children[i] as HTMLElement | undefined;
        card?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    };

    if (items.length === 0) return null;

    return (
        <section className="md:hidden py-4" aria-labelledby="watch-title">
            <h2 id="watch-title" className="px-4 text-[20px] font-bold text-slate-900 dark:text-white mb-3">Watch &amp; shop</h2>

            <div ref={trackRef} className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory px-[10vw]">
                {items.map((p, i) => {
                    const poster = cld(p.video!, POSTER, 'jpg');
                    return (
                        <div key={p.slug} data-index={i} className={`relative snap-center shrink-0 w-[80vw] aspect-[4/5] rounded-2xl overflow-hidden bg-slate-900 transition-opacity duration-300 ${i === active ? 'opacity-100' : 'opacity-50'}`}>
                            {/* Blurred fill so any video shape looks intentional */}
                            <Image src={poster} alt="" fill sizes="80vw" className="object-cover blur-2xl scale-110 opacity-70" unoptimized />
                            <video
                                ref={el => { videos.current[i] = el; }}
                                className="absolute inset-0 w-full h-full object-contain"
                                src={cld(p.video!, PREVIEW, 'mp4')}
                                poster={poster}
                                muted={muted}
                                loop
                                playsInline
                                preload={i === active ? 'auto' : 'none'}
                                aria-label={`Video of ${cleanProductName(p)}`}
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent pt-10 pb-3 pl-3 pr-16">
                                <Link href={`/products/${p.slug}`} className="block text-white">
                                    <p className="text-[15px] font-bold leading-tight line-clamp-1">{cleanProductName(p)}</p>
                                    <p className="text-[13px] opacity-90 mt-0.5">{p.price ? formatPrice(p.price) : ''} · Shop now</p>
                                </Link>
                            </div>
                            {i === active && (
                                <button
                                    type="button"
                                    onClick={() => setMuted(m => !m)}
                                    aria-label={muted ? 'Turn sound on' : 'Mute'}
                                    className="absolute right-3 bottom-3 w-10 h-10 rounded-full bg-white text-slate-900 flex items-center justify-center shadow"
                                >
                                    {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Products in the videos */}
            <div ref={stripRef} className="flex gap-2 overflow-x-auto no-scrollbar px-4 mt-3">
                {items.map((p, i) => {
                    const base = 'block shrink-0 w-[34vw] text-left rounded-xl border-2 bg-white dark:bg-slate-900 overflow-hidden';
                    return i === active ? (
                        <Link key={p.slug} href={`/products/${p.slug}`} className={`${base} border-amber-500`}>
                            <StripBody product={p} />
                            <span className="block bg-amber-500 text-white text-center text-[12px] font-bold py-1">In this video</span>
                        </Link>
                    ) : (
                        <button key={p.slug} type="button" onClick={() => goTo(i)} aria-label={`Play video of ${cleanProductName(p)}`} className={`${base} border-slate-200 dark:border-slate-700`}>
                            <StripBody product={p} />
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

function StripBody({ product }: { product: TileProduct }) {
    return (
        <div className="p-2">
            <div className="relative aspect-square w-full">
                <Image src={getImageUrl(product.image)} alt="" fill sizes="30vw" className="object-contain" />
            </div>
            <p className="mt-1.5 text-[12px] leading-tight text-slate-900 dark:text-white line-clamp-2 min-h-[2lh]">{cleanProductName(product)}</p>
            <p className="mt-0.5 text-[13px] font-bold text-slate-900 dark:text-white">{product.price ? formatPrice(product.price) : ''}</p>
        </div>
    );
}
