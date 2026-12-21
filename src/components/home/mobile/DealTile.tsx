import Link from 'next/link';
import Image from 'next/image';
import { getImageUrl } from '@/lib/image';
import { cleanProductName, formatPrice } from '@/lib/format';

export interface TileProduct {
    id: string | number;
    slug: string;
    name?: string;
    display_name?: string;
    short_name?: string;
    image?: string;
    price?: string | number;
    discount_percentage?: number;
    reservations_count?: number;
    preorder_status?: string;
    category?: unknown;
    video?: string | null;
}

const RED = 'bg-[#CC0C39]';

/** Badge + one line of context, in the style of a deal tile. */
function dealCopy(p: TileProduct) {
    const price = p.price ? formatPrice(p.price).replace(/\.00$/, '') : '';
    if (p.discount_percentage && p.discount_percentage > 0) {
        return { badge: `${Math.round(p.discount_percentage)}% off`, badgeTone: RED, line: 'Limited time deal', lineTone: 'text-[#CC0C39]' };
    }
    if (p.preorder_status === 'READY_TO_SHIP') {
        return { badge: price, badgeTone: 'bg-emerald-700', line: 'In stock in Ghana', lineTone: 'text-emerald-700 dark:text-emerald-400' };
    }
    if (p.reservations_count && p.reservations_count > 0) {
        return { badge: price, badgeTone: RED, line: `${p.reservations_count} reserved`, lineTone: 'text-[#CC0C39] dark:text-rose-400' };
    }
    return { badge: price, badgeTone: 'bg-slate-900', line: 'Pre-order now', lineTone: 'text-slate-700 dark:text-slate-300' };
}

export default function DealTile({ product }: { product: TileProduct }) {
    const { badge, badgeTone, line, lineTone } = dealCopy(product);
    return (
        <Link href={`/products/${product.slug}`} className="flex flex-col rounded-xl bg-[#F4F4F5] dark:bg-slate-800 p-2.5 min-w-0">
            <div className="relative aspect-square w-full">
                <Image
                    src={getImageUrl(product.image)}
                    alt={cleanProductName(product)}
                    fill
                    sizes="40vw"
                    className="object-contain mix-blend-multiply dark:mix-blend-normal"
                />
            </div>
            {badge && <span className={`self-start mt-2 ${badgeTone} text-white text-[12px] font-semibold rounded px-1.5 py-0.5`}>{badge}</span>}
            <span className={`mt-1 text-[12px] font-bold leading-tight line-clamp-1 ${lineTone}`}>{line}</span>
        </Link>
    );
}
