'use client';

/**
 * Desktop layout of a product page: photos on the left, title, options and
 * highlights in the middle, a buy box on the right; then details, reviews
 * and similar items. Shares its pieces with MobileProductView.
 */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, Heart, Loader2, MapPin, MessageCircle, PackageSearch, Play, Share, ShieldCheck, Truck, Wallet, Download } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName } from '@/lib/format';
import { useWishlistStore } from '@/stores/wishlistStore';
import { useUIStore } from '@/stores/uiStore';
import { usePicks } from '@/components/home/mobile/personal';
import ProductRail, { Stars, cedis, type RailProduct } from '@/components/shop/ProductRail';
import AssistantOrb from '@/components/assistant/AssistantOrb';
import { BigPrice, Options, Accordion, Description, highlightsOf, type ProductViewProps } from './MobileProductView';

interface Props extends ProductViewProps {
    onWhatsApp: () => void;
    onDownloadFlyer: () => void;
    isDownloading: boolean;
}

export default function DesktopProductView(props: Props) {
    const { product: p, price, rating, ratingCount, quantity, setQuantity, colors, sizes, selectedColor, selectedSize, setSelectedColor, setSelectedSize, isSoldOut, isAdding, isBuyingNow, onAddToCart, onBuyNow, onShare, onWhatsApp, onDownloadFlyer, isDownloading, reviews } = props;
    const name = cleanProductName(p);
    const askAssistant = useUIStore(s => s.askAssistant);

    const photos = useMemo(() => [...new Set([p.image, ...(p.images || []).map(i => i.image)].filter(Boolean) as string[])], [p]);
    const video = p.video || null;
    const [shown, setShown] = useState<string>('0');

    const saved = useWishlistStore(s => s.items.some(i => i.id === p.id));
    const addWish = useWishlistStore(s => s.addToWishlist);
    const removeWish = useWishlistStore(s => s.removeFromWishlist);
    const toggleWish = () => (saved ? removeWish(p.id) : addWish({ id: p.id, name: p.name, slug: p.slug, price: Number(p.price), image: p.image || '' }));

    const old = Number((p as unknown as { old_price?: number | string }).old_price) || 0;
    const off = old > price && price > 0 ? Math.round((1 - price / old) * 100) : 0;
    const inGhana = p.preorder_status === 'READY_TO_SHIP';
    const maxQty = inGhana && p.stock_quantity > 0 ? Math.min(10, p.stock_quantity) : 10;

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
    const mainSrc = shown === 'video' ? null : photos[Number(shown)] || photos[0];

    return (
        <div className="hidden md:block bg-white dark:bg-slate-950 text-slate-900 dark:text-white">
            <div className="max-w-[1500px] mx-auto px-6 xl:px-8 pt-4">
                {/* Breadcrumb */}
                <nav aria-label="Breadcrumb" className="text-[14px] text-slate-600 dark:text-slate-400 mb-4">
                    <Link href="/products" className="hover:underline">All products</Link>
                    {p.category?.slug && <> <span className="mx-1.5">›</span> <Link href={`/products?category=${p.category.slug}`} className="hover:underline">{p.category.name}</Link></>}
                </nav>

                <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_320px] gap-8">
                    {/* Photos */}
                    <div className="flex gap-3 self-start sticky top-28">
                        <div className="flex flex-col gap-2 w-14 shrink-0 max-h-[560px] overflow-y-auto no-scrollbar">
                            {photos.map((src, i) => (
                                <button key={src} type="button" onMouseEnter={() => setShown(String(i))} onClick={() => setShown(String(i))} aria-label={`Show photo ${i + 1}`}
                                    className={`relative w-14 h-14 rounded-lg overflow-hidden border cursor-pointer ${shown === String(i) ? 'border-2 border-emerald-700' : 'border-slate-300 dark:border-slate-700'}`}>
                                    <Image src={getImageUrl(src)} alt="" fill sizes="56px" className="object-contain" />
                                </button>
                            ))}
                            {video && (
                                <button type="button" onClick={() => setShown('video')} aria-label="Play video" className={`w-14 h-14 rounded-lg border flex items-center justify-center cursor-pointer ${shown === 'video' ? 'border-2 border-emerald-700' : 'border-slate-300 dark:border-slate-700'}`}>
                                    <Play className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                        <div className="relative flex-1 aspect-square">
                            {mainSrc ? (
                                <Image src={getImageUrl(mainSrc)} alt={name} fill priority sizes="(min-width:1280px) 600px, 45vw" className="object-contain" />
                            ) : video ? (
                                <video src={video} controls autoPlay muted playsInline className="absolute inset-0 w-full h-full object-contain bg-black rounded-xl" />
                            ) : null}
                        </div>
                    </div>

                    {/* Title, options and highlights */}
                    <div className="min-w-0">
                        <h1 className="text-[26px] leading-tight font-medium">{name}</h1>
                        {p.category?.slug && <Link href={`/products?category=${p.category.slug}`} className="mt-1 inline-block text-[15px] text-sky-800 dark:text-sky-300 hover:underline">Visit {p.category.name}</Link>}
                        <div className="mt-2 flex items-center gap-3 text-[15px]">
                            {ratingCount > 0 && <a href="#reviews"><Stars rating={rating} count={ratingCount} /></a>}
                            {!!p.reservations_count && <span><span className="font-bold">{p.reservations_count} reserved</span> this batch</span>}
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                            <p className="flex items-baseline gap-2.5">
                                {off > 0 && <span className="text-[28px] font-light text-red-600">-{off}%</span>}
                                <BigPrice value={price} />
                            </p>
                            {off > 0 && <p className="text-[14px] text-slate-500">Was: <span className="line-through">{cedis(old)}</span></p>}
                            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">Pay by Mobile Money or card at checkout.</p>
                        </div>

                        <div className="mt-2">
                            <Options label="Colour" options={colors} selected={selectedColor} onSelect={setSelectedColor} />
                            <Options label="Option" options={sizes} selected={selectedSize} onSelect={setSelectedSize} />
                        </div>

                        <div className="mt-2 flex flex-wrap gap-2">
                            <button type="button" onClick={() => askAssistant(`Tell me about the ${name}`)} className="h-10 pl-1.5 pr-4 rounded-full bg-slate-950 text-white text-[15px] inline-flex items-center gap-2 cursor-pointer">
                                <AssistantOrb size={28} /> Ask Miss London
                            </button>
                            {questions.slice(0, 3).map(q => (
                                <button key={q} type="button" onClick={() => askAssistant(`${q} (${name})`)} className="h-10 px-4 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-900 dark:text-sky-100 text-[15px] cursor-pointer">{q}</button>
                            ))}
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
                            <h2 className="text-[18px] font-bold mb-2">About this item</h2>
                            {highlights.length > 0 && (
                                <ul className="space-y-2 mb-3">
                                    {highlights.map(h => (
                                        <li key={h} className="flex gap-2 text-[15px]"><Check className="w-5 h-5 mt-0.5 shrink-0 text-emerald-700" strokeWidth={2.2} /> {h}</li>
                                    ))}
                                </ul>
                            )}
                            <Description text={p.description || ''} />
                        </div>
                    </div>

                    {/* Buy box */}
                    <aside className="self-start sticky top-28 rounded-2xl border border-slate-300 dark:border-slate-700 p-5">
                        <BigPrice value={price * quantity} />
                        <p className="mt-3 text-[15px]">
                            {inGhana ? <>Ships from our <span className="font-bold">Ghana stock</span></> : <>Pre-order: arrives in <span className="font-bold">{p.delivery_window_text || 'a few weeks'}</span></>}
                            {' '}<Link href="/shipping" className="text-sky-800 dark:text-sky-300 hover:underline">Details</Link>
                        </p>
                        <p className="mt-2 flex items-center gap-1.5 text-[14px] text-sky-800 dark:text-sky-300"><MapPin className="w-4 h-4 text-slate-700 dark:text-slate-300" /> Delivering to Accra &amp; all of Ghana</p>
                        <p className={`mt-3 text-[20px] ${isSoldOut ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}`}>{isSoldOut ? 'Sold out' : inGhana ? 'In stock' : 'Pre-order open'}</p>

                        {!isSoldOut && (
                            <label className="mt-3 flex items-center gap-2 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-[15px]">
                                Quantity:
                                <select aria-label="Quantity" value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="flex-1 bg-transparent cursor-pointer outline-none">
                                    {Array.from({ length: maxQty }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                                </select>
                            </label>
                        )}

                        <div className="mt-4 space-y-2.5">
                            <button type="button" onClick={onAddToCart} disabled={isSoldOut || isAdding} className="w-full h-11 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer">
                                {isAdding && <Loader2 className="w-4 h-4 animate-spin" />} Add to cart
                            </button>
                            <button type="button" onClick={onBuyNow} disabled={isSoldOut || isBuyingNow} className="w-full h-11 rounded-full bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white text-[15px] font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer">
                                {isBuyingNow && <Loader2 className="w-4 h-4 animate-spin" />} Buy now
                            </button>
                        </div>

                        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                            <dt className="text-slate-500">Ships from</dt><dd>{p.shipping_origin || 'Guangzhou, China'}</dd>
                            <dt className="text-slate-500">Sold by</dt><dd>{p.vendor?.business_name || "London's Imports"}</dd>
                            <dt className="text-slate-500">Payment</dt><dd>Mobile Money or card</dd>
                        </dl>

                        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                            <button type="button" onClick={toggleWish} suppressHydrationWarning className="w-full h-10 rounded-full border border-slate-400 dark:border-slate-600 text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer">
                                <Heart className={`w-4 h-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} suppressHydrationWarning /> {saved ? 'Saved to wishlist' : 'Add to wishlist'}
                            </button>
                            <div className="flex justify-between text-[14px] text-sky-800 dark:text-sky-300">
                                <button type="button" onClick={onWhatsApp} className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"><MessageCircle className="w-4 h-4" /> WhatsApp us</button>
                                <button type="button" onClick={onShare} className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"><Share className="w-4 h-4" /> Share</button>
                                <button type="button" onClick={onDownloadFlyer} disabled={isDownloading} className="inline-flex items-center gap-1.5 hover:underline cursor-pointer disabled:opacity-50"><Download className="w-4 h-4" /> Flyer</button>
                            </div>
                        </div>
                    </aside>
                </div>

                {/* Shop with confidence */}
                <div className="mt-10 py-5 border-y border-slate-200 dark:border-slate-800 grid grid-cols-4 gap-4 text-[15px] text-sky-800 dark:text-sky-300">
                    <Link href="/shipping" className="flex items-center gap-2"><Truck className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Nationwide delivery</Link>
                    <span className="flex items-center gap-2"><Wallet className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Mobile Money &amp; card</span>
                    <span className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Checked before shipping</span>
                    <Link href="/track" className="flex items-center gap-2"><PackageSearch className="w-5 h-5 text-slate-800 dark:text-slate-200" strokeWidth={1.7} /> Track every step</Link>
                </div>

                {/* Similar */}
                <section className="mt-4 -mx-4">
                    <ProductRail title="Products related to this item" products={similarItems} />
                </section>

                {/* Details */}
                <section id="details" className="mt-6 max-w-4xl">
                    <h2 className="text-[24px] font-bold pb-3 border-b border-slate-200 dark:border-slate-800">Product details</h2>
                    <Accordion title="Product specifications" open>
                        <dl className="divide-y divide-slate-100 dark:divide-slate-800 max-w-2xl">
                            {specs.map((s, i) => (
                                <div key={i} className="grid grid-cols-[40%_1fr] gap-3 py-2.5 text-[15px]">
                                    <dt className="font-semibold">{s.label}</dt>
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
                    <div className="mt-5 flex flex-wrap gap-2">
                        {questions.map(q => (
                            <button key={q} type="button" onClick={() => askAssistant(`${q} (${name})`)} className="px-4 py-2 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-900 dark:text-sky-100 text-[15px] cursor-pointer">{q}</button>
                        ))}
                    </div>
                </section>
            </div>

            <section id="reviews" className="mt-6">{reviews}</section>
        </div>
    );
}
