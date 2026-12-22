'use client';

import { useSearchParams } from 'next/navigation';

type ShopHeaderViewProps = {
    category?: string;
    featured?: boolean;
    status?: string;
};

/** Header for /products. Pure display, so the static page can render the default version. */
export function ShopHeaderView({ category, featured = false, status }: ShopHeaderViewProps) {
    const isAvailableItems = status === 'READY_TO_SHIP';
    const categoryTitle = category ? category.charAt(0).toUpperCase() + category.slice(1) : '';
    const pageDescription = isAvailableItems
        ? 'Shop items available for instant purchase in Ghana. No waiting, fast delivery on authentic products.'
        : featured
            ? 'Exclusive upcoming products from China dropping soon. Reserve your favorites before stock runs out.'
            : category
                ? `Latest ${categoryTitle} arrivals from China. Pre-order now for the next shipment.`
                : 'Browse our complete catalog of authentic fashion, tech, and kitchen products. Trusted mini-importation to Ghana.';

    return (
        <div
            className="bg-surface border-b-2 border-border-standard overflow-hidden relative z-30 pt-16 pb-16"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
                <div className="relative z-10 flex flex-col items-center">

                    {/* Tagline */}
                    <span
                        className="inline-block px-4 py-1.5 mb-4 md:mb-10 text-xs font-semibold border-x border-border-standard text-content-secondary"
                    >
                        {isAvailableItems
                            ? 'Instant Availability'
                            : featured
                                ? 'Exclusive Drop'
                                : 'A Global Journal'}
                    </span>

                    {/* Main Title */}
                    <h1
                        className="font-semibold leading-tight text-content-primary text-3xl md:text-3xl lg:text-3xl mb-10"
                    >
                        {isAvailableItems
                            ? 'Available'
                            : featured
                                ? <>The <span className="font-light">Featured</span> Drop</>
                                : category
                                    ? <>{categoryTitle} <span className="font-light text-content-secondary px-2">&amp;</span> Arrivals</>
                                    : <>Pre-order <span className="font-light text-content-secondary px-2">&amp;</span> Products</>}
                    </h1>

                    {/* Description */}
                    <p
                        className="hidden md:block text-base md:text-xl max-w-xl mx-auto leading-relaxed font-sans font-medium text-content-secondary mt-4"
                    >
                        {pageDescription}
                    </p>
                </div>
            </div>
        </div>
    );
}

/** Reads the filters from the URL in the browser, so /products itself can stay static. */
export default function ShopHeader() {
    const searchParams = useSearchParams();
    return (
        <ShopHeaderView
            category={searchParams.get('category') || undefined}
            featured={searchParams.get('featured') === 'true'}
            status={searchParams.get('status') || undefined}
        />
    );
}
