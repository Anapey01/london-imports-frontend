import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, Smartphone } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import type { TileProduct } from './DealTile';

export interface WayTile { label: string; href: string; product?: TileProduct }

/**
 * 2x2 shortcut grid. Three tiles show a real product; the fourth explains paying
 * with mobile money, the platform's own "no surprises" promise.
 */
export default function ShopYourWay({ tiles }: { tiles: WayTile[] }) {
    const shown = tiles.filter(t => t.product).slice(0, 3);
    if (shown.length < 3) return null;

    return (
        <section className="md:hidden px-4 py-4" aria-labelledby="way-title">
            <Link href="/products" className="flex items-start justify-between gap-3 mb-3">
                <h2 id="way-title" className="text-[19px] font-bold leading-snug text-slate-900 dark:text-white">
                    Shop your way | Pay with mobile money, track every step
                </h2>
                <ChevronRight className="w-6 h-6 shrink-0 mt-0.5 text-slate-900 dark:text-white" />
            </Link>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                {shown.map(t => (
                    <Link key={t.label} href={t.href} className="block">
                        <div className="relative aspect-square rounded-2xl border-2 border-sky-400/80 bg-gradient-to-b from-sky-100 to-white dark:from-slate-800 dark:to-slate-900 overflow-hidden">
                            <Image src={getImageUrl(t.product!.image)} alt="" fill sizes="45vw" className="object-contain p-3 mix-blend-multiply dark:mix-blend-normal" />
                        </div>
                        <p className="mt-1.5 text-[15px] text-slate-900 dark:text-white">{t.label}</p>
                    </Link>
                ))}
                <Link href="/how-it-works" className="block">
                    <div className="aspect-square rounded-2xl border-2 border-sky-400/80 bg-gradient-to-b from-sky-100 to-white dark:from-slate-800 dark:to-slate-900 flex flex-col items-center justify-center text-center px-3">
                        <span className="text-[13px] font-bold tracking-wide text-slate-700 dark:text-slate-300">MoMo · Card · Bank</span>
                        <span className="relative my-2 w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-[0_6px_16px_rgba(180,120,0,0.35)]">
                            <Smartphone className="w-10 h-10 text-slate-900" strokeWidth={1.75} />
                            <span className="absolute -right-1 -top-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold px-1.5 py-0.5">₵</span>
                        </span>
                        <span className="text-[13px] font-semibold text-slate-900 dark:text-white leading-tight">Pay a deposit, the rest on arrival</span>
                    </div>
                    <p className="mt-1.5 text-[15px] text-slate-900 dark:text-white">No hidden charges</p>
                </Link>
            </div>
        </section>
    );
}
