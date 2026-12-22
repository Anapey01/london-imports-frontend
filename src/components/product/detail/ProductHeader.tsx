import Link from 'next/link';
import { Store, CheckCircle2 } from 'lucide-react';
import StarRating from '@/components/StarRating';
import { formatPrice, cleanProductName } from '@/lib/format';
import { Product } from '@/types/product';

interface ProductHeaderProps {
    product: Product;
    currentPrice: number;
    effectiveRating: number;
}

export function ProductHeader({ product, currentPrice, effectiveRating }: ProductHeaderProps) {
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                {product.vendor && product.vendor.slug ? (
                    <Link
                        href={`/store/${product.vendor.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors group"
                    >
                        <Store className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white" />
                        <span>Sold by {product.vendor.business_name}</span>
                        {product.vendor.is_verified && (
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                        )}
                    </Link>
                ) : (
                    <span className="text-xs font-semibold text-content-secondary opacity-60">Original Product / London&apos;s</span>
                )}
                {product.is_discreet && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full flex items-center gap-2">
                        <div className="w-1 h-1 bg-emerald-500 rounded-full" />
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-500 dark:text-emerald-400">Discreet</span>
                    </div>
                )}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-3xl font-atelier text-content-primary leading-[1.1] text-balance">
                {cleanProductName(product)}
            </h1>
            {product.subtitle && (
                <p className="text-xs lg:text-sm font-medium text-content-secondary opacity-60 mt-1">
                    {product.subtitle}
                </p>
            )}
            
            <div className="flex items-baseline flex-wrap gap-4 pt-2">
                <span className="text-2xl sm:text-3xl lg:text-3xl font-medium text-content-primary tabular-nums leading-tight">
                    {formatPrice(currentPrice)}
                </span>
                <span className="text-xs font-semibold text-brand-emerald mb-0.5 opacity-60">
                    Minus shipping
                </span>
                
                <button 
                    onClick={() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })}
                    className="flex items-center gap-3 py-1 hover:opacity-60 transition-all ml-auto"
                >
                    <StarRating initialRating={Number(effectiveRating)} readOnly size="xs" />
                    <span className="text-xs font-semibold text-content-secondary tabular-nums">
                        ({Number(effectiveRating).toFixed(1)})
                    </span>
                </button>
            </div>
        </div>
    );
}
