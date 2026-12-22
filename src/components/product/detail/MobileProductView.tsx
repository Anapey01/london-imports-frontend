'use client';

/**
 * Phone layout of a product page: title, swipeable photos, Miss London
 * questions, options, price and delivery, buy buttons, then details,
 * reviews and similar items, with a tab bar that appears on scroll.
 * DesktopProductView is the wide-screen counterpart.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUp, Check, ChevronDown, Heart, MapPin, Share, Truck, Wallet, ShieldCheck, PackageSearch, Loader2 } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName } from '@/lib/format';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useUIStore } from '@/stores/uiStore';
import { usePicks } from '@/components/home/mobile/personal';
import ProductRail, { Stars, cedis, type RailProduct } from '@/components/shop/ProductRail';
import AssistantOrb from '@/components/assistant/AssistantOrb';
import { FormattedDescription } from '@/components/product/detail/FormattedDescription';
import type { Product } from '@/types/product';

export interface ProductViewProps {
    product: Product;
    price: number;
    rating: number;
    ratingCount: number;
    quantity: number;
    setQuantity: (n: number) => void;
    colors: string[];
    sizes: string[];
    selectedColor: string;
    selectedSize: string;
    setSelectedColor: (v: string) => void;
    setSelectedSize: (v: string) => void;
    isSoldOut: boolean;
    isAdding: boolean;
    isBuyingNow: boolean;
    onAddToCart: () => void;
    onBuyNow: () => void;
    onShare: () => void;
    /** The page's reviews block, placed under the details */
    reviews: ReactNode;
}

export function BigPrice({ value }: { value: number }) {
    const [whole, pesewas] = value.toFixed(2).split('.');
    return (
        <span className="inline-flex items-start leading-none text-slate-900 dark:text-white">
            <span className="text-[14px] mt-[5px] mr-0.5">GH₵</span>
            <span className="text-[34px] font-medium">{Number(whole).toLocaleString()}</span>
            {pesewas !== '00' && <span className="text-[14px] mt-[5px] ml-0.5">{pesewas}</span>}
        </span>
    );
}

/** Option tiles in the style of a variant picker */
export function Options({ label, options, selected, onSelect }: { label: string; options: string[]; selected: string; onSelect: (v: string) => void }) {
    if (!options.length) return null;
    return (
        <div className="py-3">
            <p className="text-[16px] text-slate-900 dark:text-white mb-2">
                {label}: <span className="font-bold">{selected || 'Choose one'}</span>
            </p>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1 md:flex-wrap md:overflow-visible md:mx-0 md:px-0">
                {options.map(o => (
                    <button
                        key={o}
                        type="button"
                        onClick={() => onSelect(o)}
                        aria-pressed={selected === o}
                        className={`shrink-0 min-w-[84px] max-w-[180px] px-4 h-12 rounded-xl text-[15px] truncate cursor-pointer transition-colors ${selected === o
                            ? 'border-2 border-emerald-700 bg-emerald-50 text-slate-900 font-semibold dark:bg-emerald-950 dark:text-white'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900'}`}
                    >
                        {o}
                    </button>
                ))}
            </div>
        </div>
    );
}

export function Accordion({ title, children, open: startOpen = false }: { title: string; children: ReactNode; open?: boolean }) {
    const [open, setOpen] = useState(startOpen);
    return (
        <div className="border-b border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center justify-between py-4 text-left cursor-pointer">
                <span className="text-[19px] font-bold text-slate-900 dark:text-white">{title}</span>
                <ChevronDown className={`w-5 h-5 text-slate-700 dark:text-slate-300 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && <div className="pb-5">{children}</div>}
        </div>
    );
}

const Divider = () => <div className="h-2 -mx-4 bg-slate-100 dark:bg-slate-900" />;

/** Up to three short selling points: the editorial highlights, else the first lines of the description */
export function highlightsOf(p: Product): string[] {
    const fromEditorial = p.editorial_data?.highlights?.map(h => (h.text ? `${h.title}: ${h.text}` : h.title)).filter(Boolean) || [];
    if (fromEditorial.length) return fromEditorial.slice(0, 3);
    return (p.description || '')
        // No regex lookbehind: Safari before iOS 16.4 cannot parse it and drops the whole chunk.
        .replace(/\.\s+/g, '.\n')
        .split(/\n+/)
        .map(l => l.replace(/^[-•*\s]+/, '').trim())
        .filter(l => l.length > 12 && l.length < 140)
        .slice(0, 3);
}

export default function MobileProductView(props: ProductViewProps) {
    const { product: p, price, rating, ratingCount, quantity, setQuantity, colors, sizes, selectedColor, selectedSize, setSelectedColor, setSelectedSize, isSoldOut, isAdding, isBuyingNow, onAddToCart, onBuyNow, onShare, reviews } = props;
    const name = cleanProductName(p);
    const askAssistant = useUIStore(s => s.askAssistant);

    // Photos (main first, no repeats)
    const photos = useMemo(() => {
        const all = [p.image, ...(p.images || []).map(i => i.image)].filter(Boolean) as string[];
        return [...new Set(all)];
    }, [p]);
    const [slide, setSlide] = useState(0);
    const track = useRef<HTMLDivElement>(null);
    const goTo = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });

    // Wishlist
    const saved = useWishlistStore(s => s.items.some(i => i.id === p.id));
    const addWish = useWishlistStore(s => s.addToWishlist);
    const removeWish = useWishlistStore(s => s.removeFromWishlist);
    const toggleWish = () => (saved ? removeWish(p.id) : addWish({ id: p.id, name: p.name, slug: p.slug, price: Number(p.price), image: p.image || '' }));

    // Price and status
    const old = Number((p as unknown as { old_price?: number | string }).old_price) || 0;
    const off = old > price && price > 0 ? Math.round((1 - price / old) * 100) : 0;
    const inGhana = p.preorder_status === 'READY_TO_SHIP';
    const maxQty = inGhana && p.stock_quantity > 0 ? Math.min(10, p.stock_quantity) : 10;

    // Tab bar: shows once the photos scroll away, pinned under the navbar
    const gallery = useRef<HTMLDivElement>(null);
    const buyButtons = useRef<HTMLDivElement>(null);
    const [tabsTop, setTabsTop] = useState<number | null>(null);
    const [pastButtons, setPastButtons] = useState(false);
    const [activeTab, setActiveTab] = useState('');
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
        const navBottom = () => document.querySelector('nav.home-tint-target')?.getBoundingClientRect().bottom ?? 56;
        const g = new IntersectionObserver(([e]) => setTabsTop(!e.isIntersecting && e.boundingClientRect.top < 0 ? Math.max(0, navBottom()) : null));
        const b = new IntersectionObserver(([e]) => setPastButtons(!e.isIntersecting && e.boundingClientRect.top < 0));
        if (gallery.current) g.observe(gallery.current);
        if (buyButtons.current) b.observe(buyButtons.current);
        const sections = ['details', 'reviews', 'similar'].map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
        const s = new IntersectionObserver(entries => {
            const hit = entries.filter(e => e.isIntersecting).sort((a, b2) => a.boundingClientRect.top - b2.boundingClientRect.top)[0];
            if (hit) setActiveTab(hit.target.id);
        }, { rootMargin: '-120px 0px -55% 0px' });
        sections.forEach(el => s.observe(el));
        return () => { g.disconnect(); b.disconnect(); s.disconnect(); };
    }, []);
    const jump = (id: string) => {
        const el = document.getElementById(id);
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (tabsTop ?? 56) - 52, behavior: 'smooth' });
    };

    // Similar items from the same category
    const { data: similar } = usePicks(p.category?.slug ? { category: p.category.slug, ordering: '-reservations_count' } : { ordering: '-reservations_count' });
    const similarItems = ((similar || []) as unknown as RailProduct[]).filter(x => x.slug !== p.slug && x.image);

    const questions = [
        inGhana ? 'How fast can this reach me?' : 'When will this arrive in Ghana?',
        sizes.length ? 'Which size should I pick?' : 'Is this the real size?',
        'What comes in the package?',
        'Is it good quality?',
    ];
    const highlights = highlightsOf(p);
    const specs = [
        ...(p.editorial_data?.specs || []),
        ...(p.category?.name && !p.editorial_data?.specs?.some(s => s.label === 'Category') ? [{ label: 'Category', value: p.category.name }] : []),
        { label: 'Ships from', value: p.shipping_origin || 'Guangzhou, China' },
        ...(p.delivery_window_text ? [{ label: 'Delivery window', value: p.delivery_window_text }] : []),
    ];

    return (
        <div className="md:hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-white">
            {/* Tab bar (in a portal: a page wrapper's transform would pin it to the page, not the screen) */}
            {tabsTop !== null && createPortal(
                <div className="md:hidden fixed left-0 right-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex h-[52px]" style={{ top: tabsTop }}>
                    {[['details', 'Details'], ['reviews', 'Reviews'], ['similar', 'Similar']].map(([id, label]) => (
                        <button key={id} type="button" onClick={() => jump(id)} className={`relative flex-1 text-[16px] cursor-pointer ${activeTab === id ? 'text-emerald-800 dark:text-emerald-400 font-semibold' : 'text-slate-800 dark:text-slate-200'}`}>
                            {label}
                            {activeTab === id && <span className="absolute left-3 right-3 bottom-0 h-[3px] rounded-t bg-emerald-700" />}
                        </button>
                    ))}
                    <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="w-[60px] flex items-center justify-center bg-emerald-50 dark:bg-emerald-950 cursor-pointer">
                        <ArrowUp className="w-5 h-5" />
                    </button>
                </div>,
                document.body
            )}

            <div className="px-4">
                {/* Title */}
                <div className="pt-3">
                    <div className="flex items-center justify-between gap-3 text-[14px]">
                        {p.category?.slug
                            ? <Link href={`/products?category=${p.category.slug}`} className="text-sky-800 dark:text-sky-300 truncate">Visit {p.category.name}</Link>
                            : <span />}
                        {ratingCount > 0 && (
                            <button type="button" onClick={() => jump('reviews')} className="shrink-0 cursor-pointer"><Stars rating={rating} count={ratingCount} /></button>
                        )}
                    </div>
                    <h1 className="mt-1.5 text-[16px] leading-snug text-slate-700 dark:text-slate-300">{name}</h1>
                    {!!p.reservations_count && <p className="mt-1 text-[15px]"><span className="font-bold">{p.reservations_count} reserved</span> this batch</p>}
                </div>

                {/* Photos */}
                <div ref={gallery} className="relative -mx-4 mt-3">
                    <div
                        ref={track}
                        onScroll={e => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
                        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
                    >
                        {photos.map((src, i) => (
                            <div key={src} className="relative shrink-0 w-full aspect-square snap-center">
                                <Image src={getImageUrl(src)} alt={i === 0 ? name : ''} fill priority={i === 0} sizes="100vw" className="object-contain px-6" />
                            </div>
                        ))}
                    </div>
                </div>
                <div className="flex items-center justify-between h-12">
                    <span className="w-24" />
                    {photos.length > 1 ? (
                        <div className="flex items-center gap-2">
                            {photos.map((_, i) => (
                                <button key={i} type="button" aria-label={`Photo ${i + 1}`} onClick={() => goTo(i)} className={`w-2.5 h-2.5 rounded-full cursor-pointer ${slide === i ? 'bg-slate-900 dark:bg-white' : 'bg-slate-300 dark:bg-slate-700'}`} />
                            ))}
                        </div>
                    ) : <span />}
                    <div className="w-24 flex justify-end gap-1">
                        <button type="button" onClick={toggleWish} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={saved} suppressHydrationWarning className="w-11 h-11 flex items-center justify-center cursor-pointer">
                            <Heart className={`w-6 h-6 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} strokeWidth={1.7} suppressHydrationWarning />
                        </button>
                        <button type="button" onClick={onShare} aria-label="Share" className="w-11 h-11 flex items-center justify-center cursor-pointer">
                            <Share className="w-6 h-6" strokeWidth={1.7} />
                        </button>
                    </div>
                </div>

                {/* Ask Miss London */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-4">
                    <button type="button" onClick={() => askAssistant(`Tell me about the ${name}`)} className="shrink-0 h-10 pl-1.5 pr-4 rounded-full bg-slate-950 text-white text-[15px] inline-flex items-center gap-2 cursor-pointer">
                        <AssistantOrb size={28} /> Ask Miss London
                    </button>
                    {questions.slice(0, 2).map(q => (
                        <button key={q} type="button" onClick={() => askAssistant(`${q} (${name})`)} className="shrink-0 h-10 px-4 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-900 dark:text-sky-100 text-[15px] cursor-pointer">
                            {q}
                        </button>
                    ))}
                </div>

                <Divider />

                {/* Options */}
                <Options label="Colour" options={colors} selected={selectedColor} onSelect={setSelectedColor} />
                <Options label="Option" options={sizes} selected={selectedSize} onSelect={setSelectedSize} />
                {(colors.length > 0 || sizes.length > 0) && <Divider />}

                {/* Price, delivery and buy buttons */}
                <div className="py-4">
                    <p className="flex items-baseline gap-2.5 flex-wrap">
                        {off > 0 && <span className="text-[28px] font-light text-red-600">-{off}%</span>}
                        <BigPrice value={price} />
                    </p>
                    {off > 0 && <p className="text-[14px] text-slate-500 mt-0.5">Was: <span className="line-through">{cedis(old)}</span></p>}

                    <p className="mt-4 text-[16px]">
                        {inGhana
                            ? <>Ships from our <span className="font-bold">Ghana stock</span></>
                            : <>Pre-order: arrives in <span className="font-bold">{p.delivery_window_text || 'a few weeks'}</span></>}
                        {' '}<Link href="/shipping" className="text-sky-800 dark:text-sky-300 underline">Details</Link>
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-[16px] text-sky-800 dark:text-sky-300">
                        <MapPin className="w-5 h-5 text-slate-700 dark:text-slate-300" strokeWidth={1.7} /> Delivering to Accra &amp; all of Ghana
                    </p>
                    <p className={`mt-4 text-[22px] ${isSoldOut ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
                        {isSoldOut ? 'Sold out' : inGhana ? 'In stock' : 'Pre-order open'}
                    </p>

                    {!isSoldOut && (
                        <label className="mt-3 relative flex items-center h-12 px-4 rounded-xl border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-900 text-[17px]">
                            Quantity: <span className="ml-1.5">{quantity}</span>
                            <ChevronDown className="ml-auto w-5 h-5" />
                            <select aria-label="Quantity" value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="absolute inset-0 opacity-0 cursor-pointer">
                                {Array.from({ length: maxQty }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </label>
                    )}

                    <div ref={buyButtons} className="mt-4 space-y-3">
                        <button type="button" onClick={onAddToCart} disabled={isSoldOut || isAdding} className="w-full h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[17px] font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer">
                            {isAdding && <Loader2 className="w-5 h-5 animate-spin" />} Add to cart
                        </button>
                        <button type="button" onClick={onBuyNow} disabled={isSoldOut || isBuyingNow} className="w-full h-12 rounded-full bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-[17px] font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer">
                            {isBuyingNow && <Loader2 className="w-5 h-5 animate-spin" />} Buy now
                        </button>
                    </div>
                    <p className="mt-3 text-[14px] text-slate-600 dark:text-slate-400">Pay by Mobile Money or card. Sold by {p.vendor?.business_name || "London's Imports"}.</p>
                </div>

                <Divider />

                <div className="py-4">
                    <p className="text-[18px] font-bold mb-2">Save this item</p>
                    <button type="button" onClick={toggleWish} suppressHydrationWarning className="w-full h-11 rounded-full border border-slate-400 dark:border-slate-600 text-[16px] cursor-pointer">
                        {saved ? 'Saved to your wishlist' : 'Add to wishlist'}
                    </button>
                </div>

                <Divider />

                <div className="py-4">
                    <p className="text-[20px] font-bold mb-3">Shop with confidence</p>
                    <div className="grid grid-cols-2 gap-y-3 gap-x-3 text-[15px] text-sky-800 dark:text-sky-300">
                        <Link href="/shipping" className="flex items-center gap-2"><Truck className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Nationwide delivery</Link>
                        <span className="flex items-center gap-2"><Wallet className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Mobile Money &amp; card</span>
                        <span className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Checked before shipping</span>
                        <Link href="/track" className="flex items-center gap-2"><PackageSearch className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Track every step</Link>
                    </div>
                </div>

                <Divider />

                {/* Details */}
                <section id="details" className="pt-4">
                    <h2 className="text-[24px] font-bold pb-3 border-b border-slate-200 dark:border-slate-800">Product details</h2>
                    <Accordion title="Top highlights" open>
                        {highlights.length > 0 && (
                            <ul className="space-y-2 mb-4">
                                {highlights.map(h => (
                                    <li key={h} className="flex gap-2 text-[16px] text-slate-800 dark:text-slate-200">
                                        <Check className="w-5 h-5 mt-0.5 shrink-0 text-emerald-700" strokeWidth={2.2} /> {h}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Description text={p.description || ''} />
                        <div className="mt-4 flex flex-wrap gap-2">
                            {questions.map(q => (
                                <button key={q} type="button" onClick={() => askAssistant(`${q} (${name})`)} className="px-4 py-2 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-900 dark:text-sky-100 text-[15px] text-left cursor-pointer">
                                    {q}
                                </button>
                            ))}
                        </div>
                    </Accordion>
                    <Accordion title="Product specifications">
                        <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                            {specs.map((s, i) => (
                                <div key={i} className="grid grid-cols-[42%_1fr] gap-3 py-2.5 text-[15px]">
                                    <dt className="font-semibold text-slate-900 dark:text-white">{s.label}</dt>
                                    <dd className="text-slate-700 dark:text-slate-300">{s.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </Accordion>
                    <Accordion title="Delivery & payment">
                        <div className="space-y-2 text-[15px] text-slate-700 dark:text-slate-300">
                            <p>{inGhana ? 'This item is already in Ghana and ships from our local stock.' : `This is a pre-order from China. It arrives in ${p.delivery_window_text || 'a few weeks'}.`}</p>
                            <p>Pay by Mobile Money or card at checkout. You can follow your order from China to your door.</p>
                            <Link href="/shipping" className="inline-block text-sky-800 dark:text-sky-300 underline">Delivery details</Link>
                        </div>
                    </Accordion>
                    {photos.length > 1 && (
                        <Accordion title="Product image gallery">
                            <div className="flex gap-2 overflow-x-auto no-scrollbar">
                                {photos.map((src, i) => (
                                    <button key={src} type="button" aria-label={`Show photo ${i + 1}`} onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); goTo(i); }} className="relative shrink-0 w-24 h-24 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer">
                                        <Image src={getImageUrl(src)} alt="" fill sizes="96px" className="object-contain" />
                                    </button>
                                ))}
                            </div>
                        </Accordion>
                    )}
                </section>
            </div>

            <section id="reviews" className="pt-2">{reviews}</section>

            <section id="similar">
                <ProductRail title="You might also like" products={similarItems} />
            </section>

            {/* Pinned add to cart, once the buy buttons scroll away (covers the bottom nav) */}
            {mounted && createPortal(<div className={`md:hidden fixed inset-x-0 bottom-0 z-[60] bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 safe-area-bottom transition-transform duration-300 ${pastButtons && !isSoldOut ? 'translate-y-0' : 'translate-y-full'}`} aria-hidden={!pastButtons}>
                <div className="flex items-center gap-3 h-[64px] pl-3 pr-2">
                    <button type="button" onClick={onAddToCart} disabled={isAdding} tabIndex={pastButtons ? 0 : -1} className="flex-1 h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[16px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer">
                        {isAdding && <Loader2 className="w-5 h-5 animate-spin" />} Add to cart · {cedis(price * quantity)}
                    </button>
                    <button type="button" aria-label="Ask Miss London" tabIndex={pastButtons ? 0 : -1} onClick={() => useUIStore.getState().setAssistantOpen(true)} className="w-14 h-12 flex items-center justify-center cursor-pointer">
                        <AssistantOrb size={34} />
                    </button>
                </div>
            </div>, document.body)}
        </div>
    );
}

export function Description({ text }: { text: string }) {
    const [more, setMore] = useState(false);
    if (!text.trim()) return null;
    return (
        <div>
            <div className={`relative text-[15px] text-slate-700 dark:text-slate-300 ${more ? '' : 'max-h-24 overflow-hidden'}`}>
                <FormattedDescription text={text} />
                {!more && <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white dark:from-slate-950" />}
            </div>
            <button type="button" onClick={() => setMore(!more)} className="mt-1 inline-flex items-center gap-1 text-[15px] text-sky-800 dark:text-sky-300 cursor-pointer">
                <ChevronDown className={`w-4 h-4 transition-transform ${more ? 'rotate-180' : ''}`} /> {more ? 'See less' : 'See more'}
            </button>
        </div>
    );
}
