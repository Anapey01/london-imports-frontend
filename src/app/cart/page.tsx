/**
 * London's Imports - Cart Page
 * Total with a breakdown, one big checkout button, tickable items with a
 * quantity stepper / delete / save for later / share, then products that go
 * with what's in the cart.
 */
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCartStore, type CartItem } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useWishlistStore } from '@/stores/wishlistStore';
import { getImageUrl } from '@/lib/image';
import { cleanProductName } from '@/lib/format';
import { siteConfig } from '@/config/site';
import { Check, ChevronDown, ChevronUp, Minus, Plus, Share, ShoppingCart, Trash2 } from 'lucide-react';
import { trackBeginCheckout, trackAddToCart, trackUserIntent } from '@/lib/analytics';
import { useToast } from '@/components/Toast';
import ProductRail, { cedis, type RailProduct } from '@/components/shop/ProductRail';
import { categoryOf, usePicks, useSignals, type ViewedProduct } from '@/components/home/mobile/personal';

type CartProduct = CartItem['product'] & { old_price?: number | string | null; category?: unknown; category_name?: string };

/** GH₵1,099⁰⁰: small currency, big cedis, raised pesewas */
function BigPrice({ value }: { value: number }) {
    const [whole, dec] = value.toFixed(2).split('.');
    return (
        <span className="inline-flex items-start text-slate-900 dark:text-white leading-none">
            <span className="text-[13px] mt-[3px] mr-px">GH₵</span>
            <span className="text-[26px] font-medium tracking-tight">{Number(whole).toLocaleString()}</span>
            <span className="text-[13px] mt-[3px]">{dec}</span>
        </span>
    );
}

function Tick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={on}
            aria-label={label}
            onClick={onClick}
            className={`w-[26px] h-[26px] rounded-[5px] flex items-center justify-center border-2 transition-colors ${on ? 'bg-sky-700 border-sky-700' : 'bg-white border-slate-400'}`}
        >
            {on && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
        </button>
    );
}

const pill = 'h-10 px-3.5 shrink-0 inline-flex items-center justify-center rounded-full border border-slate-400/80 dark:border-slate-600 bg-white dark:bg-slate-900 text-[13.5px] text-slate-900 dark:text-white active:bg-slate-100 dark:active:bg-slate-800';

export default function CartPage() {
    const router = useRouter();
    const { cart, guestItems, isLoading, fetchCart, removeFromCart, updateQuantity, clearCart, selectedItemIds, setSelectedItems } = useCartStore();
    const addToWishlist = useWishlistStore(s => s.addToWishlist);
    const isAuthenticated = useAuthStore(s => s.isAuthenticated);
    const { showToast } = useToast();
    const [mounted, setMounted] = useState(false);
    const [showBreakdown, setShowBreakdown] = useState(true);
    const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
    const [pinned, setPinned] = useState<number | null>(null);
    const mainButton = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        fetchCart();
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, [fetchCart]);

    // Server cart when signed in (HttpOnly cookies, so no token check), otherwise guest items
    const items = useMemo(() => (isAuthenticated ? cart?.items || [] : guestItems), [isAuthenticated, cart, guestItems]);

    // Start from the selection the shopper left last time (empty = everything)
    const restored = useRef(false);
    useEffect(() => {
        if (restored.current || !mounted || !items.length) return;
        restored.current = true;
        const kept = selectedItemIds.filter(id => items.some(i => i.id === id));
        if (kept.length) setUnchecked(new Set(items.filter(i => !kept.includes(i.id)).map(i => i.id)));
    }, [mounted, items, selectedItemIds]);

    const chosen = useMemo(() => items.filter(i => !unchecked.has(i.id)), [items, unchecked]);

    // Checkout reads the selection from the store; an empty list means "the whole cart"
    useEffect(() => {
        if (!restored.current) return;
        const ids = chosen.length === items.length || !chosen.length ? [] : chosen.map(i => i.id);
        if (ids.join() !== selectedItemIds.join()) setSelectedItems(ids);
    }, [chosen, items.length, selectedItemIds, setSelectedItems]);

    const totals = useMemo(() => {
        let sub = 0, ship = 0, saved = 0, count = 0;
        for (const i of chosen) {
            const p = i.product as CartProduct;
            const unit = Number(i.unit_price || 0);
            sub += unit * i.quantity;
            ship += Number(p?.estimated_shipping_fee || 0) * i.quantity;
            const old = Number(p?.old_price || 0);
            if (old > unit) saved += (old - unit) * i.quantity;
            count += i.quantity;
        }
        return { sub, ship, saved, count, total: sub + ship };
    }, [chosen]);

    useEffect(() => {
        if (items.length > 0) trackUserIntent(totals.sub, items.length);
    }, [totals.sub, items.length]);

    // Once the big button scrolls away, pin a copy under the top bar
    useEffect(() => {
        const el = mainButton.current;
        if (!el) return;
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting || e.boundingClientRect.top > 0) return setPinned(null);
            const bar = document.querySelector('nav.home-tint-target');
            setPinned(Math.max(0, bar?.getBoundingClientRect().bottom ?? 0));
        });
        io.observe(el);
        return () => io.disconnect();
    }, [mounted, items.length]);

    // Recommendations built from what's in the cart
    const { byId, viewedCat } = useSignals();
    const inCart = useMemo(() => new Set(items.map(i => i.product?.slug)), [items]);
    const cartCat = useMemo(() => {
        for (const i of items) {
            const c = categoryOf(i.product as unknown as ViewedProduct, byId);
            if (c) return c;
        }
        return undefined;
    }, [items, byId]);
    const { data: withCart = [] } = usePicks(cartCat ? { category: cartCat.slug, ordering: '-reservations_count' } : null);
    const recParams: Record<string, string> = viewedCat && viewedCat.slug !== cartCat?.slug ? { category: viewedCat.slug } : { ordering: '-reservations_count' };
    const { data: recs = [] } = usePicks(mounted ? recParams : null);
    const frequently = useMemo(() => withCart.filter(p => p.image && !inCart.has(p.slug)).slice(0, 10), [withCart, inCart]);
    const recommended = useMemo(() => {
        const used = new Set(frequently.map(p => p.slug));
        return recs.filter(p => p.image && !inCart.has(p.slug) && !used.has(p.slug)).slice(0, 10);
    }, [recs, frequently, inCart]);

    const handleCheckout = () => {
        if (!chosen.length) return;
        if (cart) trackBeginCheckout(cart);
        router.push(isAuthenticated ? '/checkout' : '/login?redirect=/checkout');
    };

    const toggle = (id: string) =>
        setUnchecked(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const saveForLater = async (item: CartItem) => {
        addToWishlist(item.product);
        await removeFromCart(item.id);
        showToast('Saved to your wishlist', 'success');
    };

    const share = async (item: CartItem) => {
        const url = `${window.location.origin}/products/${item.product.slug}`;
        const title = cleanProductName(item.product);
        try {
            if (navigator.share) await navigator.share({ title, url });
            else {
                await navigator.clipboard.writeText(url);
                showToast('Link copied', 'success');
            }
        } catch {
            /* shopper closed the share sheet */
        }
    };

    const tabs = [
        { label: 'Cart', href: '/cart', on: true },
        { label: 'Wishlist', href: '/wishlist' },
        { label: 'Buy again', href: isAuthenticated ? '/profile#buy-again' : '/login' },
        { label: 'Your orders', href: isAuthenticated ? '/profile/orders' : '/login' },
    ];

    const proceedLabel = `Proceed to checkout (${totals.count} item${totals.count === 1 ? '' : 's'})`;
    const rails = (
        <>
            <ProductRail title="Frequently bought with items in your cart" products={frequently as unknown as RailProduct[]} />
            <ProductRail title={items.length ? 'Recommended for you' : 'Popular right now'} products={recommended as unknown as RailProduct[]} />
        </>
    );

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 pb-6">
            {/* Tabs */}
            <div className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                <div className="max-w-3xl mx-auto flex gap-6 overflow-x-auto no-scrollbar px-4">
                    {tabs.map(t => (
                        <Link
                            key={t.label}
                            href={t.href}
                            aria-current={t.on ? 'page' : undefined}
                            className={`shrink-0 py-3 text-[15px] border-b-[3px] ${t.on ? 'border-slate-900 dark:border-white font-semibold text-slate-900 dark:text-white' : 'border-transparent text-slate-700 dark:text-slate-300'}`}
                        >
                            {t.label}
                        </Link>
                    ))}
                </div>
            </div>

            <div className="max-w-3xl mx-auto">
                {!mounted || (isLoading && !items.length) ? (
                    <div className="bg-white dark:bg-slate-950 px-4 py-6 space-y-4" aria-busy>
                        <div className="h-8 w-48 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
                        <div className="h-12 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
                        <div className="h-40 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
                    </div>
                ) : items.length === 0 ? (
                    <>
                        <div className="bg-white dark:bg-slate-950 px-4 py-8 flex items-center gap-5">
                            <div className="w-24 h-24 shrink-0 rounded-full bg-amber-50 dark:bg-slate-800 flex items-center justify-center">
                                <ShoppingCart className="w-11 h-11 text-amber-500" strokeWidth={1.5} />
                            </div>
                            <div>
                                <h1 className="text-[20px] font-bold text-slate-900 dark:text-white">Your cart is empty</h1>
                                <Link href="/products" className="text-[14px] text-sky-700 dark:text-sky-400">Shop today&apos;s picks</Link>
                            </div>
                        </div>
                        <div className="bg-white dark:bg-slate-950 px-4 pb-6 space-y-3">
                            {!isAuthenticated && (
                                <Link href="/login?redirect=/cart" className="h-12 flex items-center justify-center rounded-full bg-emerald-700 text-white text-[15px] font-medium">
                                    Sign in to your account
                                </Link>
                            )}
                            <Link href="/products" className={`${pill} w-full h-12 text-[15px]`}>
                                Continue shopping
                            </Link>
                        </div>
                        <div className="mt-2">{rails}</div>
                    </>
                ) : (
                    <>
                        {/* Total + checkout */}
                        <section className="bg-white dark:bg-slate-950 px-4 pt-4 pb-5">
                            <h1 className="flex items-baseline gap-2 text-[22px] text-slate-900 dark:text-white">
                                Total <BigPrice value={totals.total} />
                            </h1>
                            <button
                                type="button"
                                onClick={() => setShowBreakdown(v => !v)}
                                aria-expanded={showBreakdown}
                                className="mt-1 inline-flex items-center gap-1 text-[15px] text-sky-700 dark:text-sky-400"
                            >
                                {showBreakdown ? 'Hide total' : 'Show total'}
                                {showBreakdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>

                            {showBreakdown && (
                                <dl className="mt-2 space-y-1 text-[15px] text-slate-900 dark:text-white">
                                    <div className="flex justify-between"><dt>Items:</dt><dd className="tabular-nums">{cedis(totals.sub)}</dd></div>
                                    <div className="flex justify-between"><dt>Estimated shipping:</dt><dd className="tabular-nums">{cedis(totals.ship)}</dd></div>
                                    <div className="flex justify-between pt-2 text-[17px] font-bold"><dt>Order total:</dt><dd className="tabular-nums">{cedis(totals.total)}</dd></div>
                                </dl>
                            )}

                            {totals.saved > 0 && (
                                <p className="mt-3 rounded-lg border border-teal-200 bg-teal-50 dark:bg-teal-950/40 dark:border-teal-900 px-3 py-2.5 text-[15px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    {cedis(totals.saved)} saved
                                </p>
                            )}

                            <button
                                ref={mainButton}
                                type="button"
                                onClick={handleCheckout}
                                disabled={!chosen.length || isLoading}
                                className="mt-4 w-full h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-[16px] font-medium active:scale-[0.99] transition"
                            >
                                {chosen.length ? proceedLabel : 'Select items to check out'}
                            </button>
                            <p className="mt-2 text-center text-[12.5px] text-slate-500 dark:text-slate-400">
                                Shipping is confirmed at checkout. Pay by Mobile Money or card.
                            </p>
                        </section>

                        {/* Select all / none */}
                        <div className="bg-white dark:bg-slate-950 mt-px px-4 py-3 border-t border-slate-200 dark:border-slate-800">
                            <button
                                type="button"
                                className="text-[15px] text-sky-700 dark:text-sky-400"
                                onClick={() => setUnchecked(chosen.length ? new Set(items.map(i => i.id)) : new Set())}
                            >
                                {chosen.length ? 'Deselect all items' : 'Select all items'}
                            </button>
                        </div>

                        {/* Items */}
                        <ul className="bg-white dark:bg-slate-950 px-2.5 pb-3 space-y-2.5">
                            {items.map(item => {
                                const p = item.product as CartProduct;
                                const unit = Number(item.unit_price || 0);
                                const old = Number(p.old_price || 0);
                                const off = old > unit && unit > 0 ? Math.round((1 - unit / old) * 100) : 0;
                                const name = cleanProductName(p);
                                const soldOut = !p.is_preorder && p.stock_quantity === 0;
                                return (
                                    <li key={item.id} className="rounded-lg bg-[#F7F8F8] dark:bg-slate-900 p-3">
                                        <div className="flex gap-3">
                                            <div className="relative shrink-0">
                                                <Link href={`/products/${p.slug}`} className="block relative w-[108px] h-[124px] rounded-md overflow-hidden">
                                                    {p.image ? (
                                                        <Image src={getImageUrl(p.image)} alt={name} fill sizes="108px" className="object-contain mix-blend-multiply dark:mix-blend-normal" />
                                                    ) : (
                                                        <span className="absolute inset-0 flex items-center justify-center text-slate-300"><ShoppingCart className="w-6 h-6" /></span>
                                                    )}
                                                </Link>
                                                <span className="absolute -top-1 -left-1">
                                                    <Tick on={!unchecked.has(item.id)} onClick={() => toggle(item.id)} label={`Include ${name} in this order`} />
                                                </span>
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <Link href={`/products/${p.slug}`} className="block text-[15px] leading-snug text-slate-900 dark:text-white line-clamp-2">{name}</Link>
                                                <p className="mt-1 flex items-baseline gap-2 flex-wrap">
                                                    {off > 0 && <span className="text-[20px] text-red-600">-{off}%</span>}
                                                    <BigPrice value={unit} />
                                                </p>
                                                {off > 0 && (
                                                    <p className="text-[13px] text-slate-500 dark:text-slate-400">
                                                        Was: <span className="line-through">{cedis(old)}</span>
                                                    </p>
                                                )}
                                                {(item.selected_size || item.selected_color) && (
                                                    <p className="mt-0.5 text-[13px] text-slate-700 dark:text-slate-300">
                                                        {[item.selected_size && `Size: ${item.selected_size}`, item.selected_color && `Colour: ${item.selected_color}`].filter(Boolean).join(' · ')}
                                                    </p>
                                                )}
                                                <p className={`mt-1 text-[14px] ${soldOut ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
                                                    {soldOut ? 'Out of stock' : p.is_preorder ? 'Pre-order' : 'In stock in Ghana'}
                                                </p>
                                                {p.is_preorder && p.delivery_window_text && (
                                                    <p className="text-[13px] text-slate-700 dark:text-slate-300">Arrives {p.delivery_window_text}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-3 flex items-center gap-1.5">
                                            <div className="h-10 shrink-0 inline-flex items-center rounded-full border-2 border-slate-900 dark:border-white bg-white dark:bg-slate-900">
                                                <button
                                                    type="button"
                                                    className="w-9 h-full flex items-center justify-center text-slate-900 dark:text-white"
                                                    aria-label={item.quantity > 1 ? 'Decrease quantity' : `Remove ${name}`}
                                                    onClick={() => (item.quantity > 1 ? updateQuantity(item.id, item.quantity - 1) : removeFromCart(item.id))}
                                                >
                                                    {item.quantity > 1 ? <Minus className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                                                </button>
                                                <span className="min-w-6 text-center text-[16px] font-semibold tabular-nums text-slate-900 dark:text-white" aria-live="polite">{item.quantity}</span>
                                                <button
                                                    type="button"
                                                    className="w-9 h-full flex items-center justify-center text-slate-900 dark:text-white"
                                                    aria-label="Increase quantity"
                                                    onClick={() => {
                                                        updateQuantity(item.id, item.quantity + 1);
                                                        trackAddToCart(item.product, 1);
                                                    }}
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <button type="button" className={pill} onClick={() => removeFromCart(item.id)} aria-label={`Delete ${name}`}>Delete</button>
                                            <button type="button" className={pill} onClick={() => saveForLater(item)}>Save for later</button>
                                            <button type="button" className={`${pill} w-10 px-0`} onClick={() => share(item)} aria-label={`Share ${name}`}>
                                                <Share size={17} className="shrink-0" />
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>

                        <div className="bg-white dark:bg-slate-950 px-4 pb-5 flex items-center justify-between gap-3 text-[14px]">
                            <a href={`https://wa.me/${siteConfig.whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-sky-700 dark:text-sky-400">
                                Questions? Chat with us on WhatsApp
                            </a>
                            <button type="button" onClick={() => clearCart()} className="text-slate-500 dark:text-slate-400">Remove all</button>
                        </div>

                        <div className="mt-2 space-y-2">{rails}</div>
                    </>
                )}
            </div>

            {/* Pinned checkout button once the main one has scrolled away */}
            {pinned !== null && items.length > 0 && (
                <div className="fixed left-0 right-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 py-2.5 shadow-sm" style={{ top: pinned }}>
                    <div className="max-w-3xl mx-auto">
                        <button
                            type="button"
                            onClick={handleCheckout}
                            disabled={!chosen.length}
                            className="w-full h-11 rounded-full bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-[15px] font-medium"
                        >
                            {chosen.length ? proceedLabel : 'Select items to check out'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
