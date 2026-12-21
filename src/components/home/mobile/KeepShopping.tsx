'use client';

/**
 * "Keep shopping for": the categories this shopper has been browsing, with
 * how many items they viewed in each, then fresh items from their top one.
 * Hidden for shoppers with no browsing history.
 */
import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight } from 'lucide-react';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';
import { usePicks, useViewedGroups } from './personal';

export default function KeepShopping() {
    const { viewed, groups } = useViewedGroups();

    const top = useMemo(() => [...groups].sort((a, b) => b.count - a.count)[0], [groups]);
    const { data } = usePicks(top ? { category: top.slug } : null);

    const more = useMemo(() => {
        const seen = new Set(viewed.map(p => p.slug));
        const fresh = (data || []).filter(p => p.image && !seen.has(p.slug));
        // "Recommended for you" may already show the first four of this list
        return (fresh.length >= 8 ? fresh.slice(4) : fresh).slice(0, 4);
    }, [data, viewed]);

    if (!groups.length) return null;

    return (
        <section className="md:hidden bg-white dark:bg-slate-950 py-5" aria-labelledby="keep-title">
            <Link href="/products" className="flex items-center justify-between px-4 mb-3">
                <h2 id="keep-title" className="text-[20px] font-bold text-slate-900 dark:text-white">Keep shopping for</h2>
                <ChevronRight className="w-5 h-5 text-slate-900 dark:text-white" />
            </Link>
            <div className="grid grid-rows-2 grid-flow-col auto-cols-[31%] gap-x-2.5 gap-y-4 overflow-x-auto no-scrollbar px-4">
                {groups.slice(0, 9).map(g => (
                    <Link key={g.slug} href={`/products?category=${g.slug}`} className="min-w-0">
                        <div className="relative aspect-square rounded-xl bg-[#F4F4F5] dark:bg-slate-800 overflow-hidden">
                            <Image src={getImageUrl(g.latest.image)} alt="" fill sizes="31vw" className="object-contain p-2 mix-blend-multiply dark:mix-blend-normal" />
                        </div>
                        <p className="mt-1.5 text-[14px] text-slate-900 dark:text-white truncate">{g.name}</p>
                        <p className="text-[12px] text-slate-500 dark:text-slate-400">{g.count} viewed</p>
                    </Link>
                ))}
            </div>

            {top && more.length >= 2 && (
                <div className="mt-6">
                    <Link href={`/products?category=${top.slug}`} className="flex items-center justify-between gap-3 px-4 mb-3">
                        <h2 className="text-[20px] font-bold leading-tight text-slate-900 dark:text-white">Continue shopping for {top.name}</h2>
                        <ChevronRight className="w-5 h-5 shrink-0 text-slate-900 dark:text-white" />
                    </Link>
                    <div className="grid grid-cols-2 gap-2.5 px-4">
                        {more.map(p => (
                            <Link key={p.slug} href={`/products/${p.slug}`} className="min-w-0">
                                <div className="relative aspect-square rounded-xl bg-[#F4F4F5] dark:bg-slate-800 overflow-hidden">
                                    <Image src={getImageUrl(p.image)} alt="" fill sizes="46vw" className="object-contain p-3 mix-blend-multiply dark:mix-blend-normal" />
                                </div>
                                <p className="mt-1.5 text-[13px] text-slate-900 dark:text-white line-clamp-1">{cleanProductName(p)}</p>
                                <p className="text-[15px] font-semibold text-slate-900 dark:text-white">{p.price ? formatPrice(p.price).replace(/\.00$/, '') : ''}</p>
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}
