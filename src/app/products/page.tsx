import { Suspense } from 'react';
import HowItWorksBar from '@/components/HowItWorksBar';
import { getCategories, getProducts } from '@/lib/fetchers';
import ProductGrid from '@/components/ProductGrid';
import ShopHeader, { ShopHeaderView } from '@/components/ShopHeader';
import ScrollTint from '@/components/ScrollTint';
import { Metadata } from 'next';

// Static ISR page. Filters (?category=, ?search=, ?status=, ?featured=, ?ordering=) are read
// in the browser by ShopHeader and ProductGrid, so this page must not read searchParams:
// doing so made every /products request a full server render.
export const revalidate = 36000; // 10 hours

export const metadata: Metadata = {
    title: 'Shop All Imports from China | Quality Pre-order Deals | London\'s Imports',
    description: 'Browse our complete catalog of authentic fashion, tech, and kitchen products. Trusted mini-importation to Ghana.',
    alternates: { canonical: '/products' },
};

const DEFAULT_ORDERING = 'price';

export default async function ProductsPage() {
    const [categories, productsData] = await Promise.all([
        getCategories(),
        getProducts({
            category: '',
            search: '',
            status: '',
            featured: 'false',
            ordering: DEFAULT_ORDERING,
            limit: '50'
        })
    ]);

    const initialProducts = productsData?.results || [];

    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "name": "Pre-order Products",
                "description": metadata.description,
                "url": "https://londonsimports.com/products",
                "mainEntity": {
                    "@type": "ItemList",
                    "numberOfItems": initialProducts.length,
                    "itemListElement": initialProducts.map((p: { slug: string }, i: number) => ({
                        "@type": "ListItem",
                        "position": i + 1,
                        "url": `https://londonsimports.com/products/${p.slug}`
                    }))
                }
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://londonsimports.com" },
                    { "@type": "ListItem", "position": 2, "name": "Products", "item": "https://londonsimports.com/products" }
                ]
            }
        ]
    };

    return (
        <div className="min-h-screen md:bg-surface">
            {/* Mobile: no banner, just the products over a backdrop that shifts colour as you scroll */}
            <ScrollTint />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <div className="hidden md:block">
                <Suspense fallback={<ShopHeaderView />}>
                    <ShopHeader />
                </Suspense>

                {/* Trust Signal: How it Works */}
                <HowItWorksBar />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-1 pb-8 md:py-8">
                {/* Client-side search/filter; filtered views fetch their own data in the browser */}
                <Suspense fallback={<div className="h-96 animate-pulse bg-slate-50/50 rounded-[2.5rem]" />}>
                    <ProductGrid
                        initialProducts={initialProducts}
                        initialCount={productsData?.count}
                        initialHasNext={!!productsData?.next}
                        categories={categories}
                        initialOrdering={DEFAULT_ORDERING}
                    />
                </Suspense>
            </div>
        </div>
    );
}
