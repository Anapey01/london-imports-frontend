'use client';

/**
 * Mobile-only page backdrop that drifts from one colour to the next as the
 * shopper scrolls: each colour holds for a moment, then blends into the next.
 * The navbar and the phone's status bar follow it (see .home-tint-target in
 * globals.css). Respects reduced motion by keeping the first colour.
 */
import { useEffect } from 'react';

const PALETTE = ['#F6E7D2', '#F7D9E3', '#E6DDF7', '#D8EEE4', '#DAE8F8', '#F8E2CF', '#EDE3F5'];
/** Pixels of scrolling from one colour to the next */
const SPAN = 900;

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
/** Hold the colour for the first part of each span, then ease into the next */
const ease = (t: number) => {
    const x = Math.max(0, Math.min((t - 0.35) / 0.65, 1));
    return x * x * (3 - 2 * x);
};

export default function ScrollTint() {
    useEffect(() => {
        if (window.matchMedia('(min-width: 768px)').matches) return;
        const root = document.documentElement;
        const meta = document.querySelector('meta[name="theme-color"]');
        const before = {
            tint: root.style.getPropertyValue('--home-tint'),
            ink: root.style.getPropertyValue('--home-ink'),
            meta: meta?.getAttribute('content') ?? null,
        };
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let frame = 0;
        const paint = () => {
            const pos = still ? 0 : window.scrollY / SPAN;
            const i = Math.floor(pos) % PALETTE.length;
            const colour = mix(PALETTE[i], PALETTE[(i + 1) % PALETTE.length], ease(pos - Math.floor(pos)));
            root.style.setProperty('--home-tint', colour);
            root.style.setProperty('--home-ink', '#0f172a');
            if (meta && !root.classList.contains('dark')) meta.setAttribute('content', colour);
        };
        const onScroll = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(paint);
        };
        paint();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
            root.style.setProperty('--home-tint', before.tint);
            root.style.setProperty('--home-ink', before.ink);
            if (meta && before.meta !== null) meta.setAttribute('content', before.meta);
        };
    }, []);

    // data-home-hero switches on the navbar tint; the layer paints the page behind the products
    return (
        <div
            aria-hidden
            data-home-hero="on"
            className="md:hidden fixed inset-0 -z-10 pointer-events-none bg-(--home-tint) dark:bg-[color-mix(in_srgb,var(--home-tint)_22%,#020617)]"
        />
    );
}
