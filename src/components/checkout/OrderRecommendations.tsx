'use client';

import { useEffect, useState } from 'react';
import { productsAPI } from '@/lib/api';
import ProductRail, { type RailProduct } from '@/components/shop/ProductRail';
import { Product } from '@/stores/cartStore';

export default function OrderRecommendations({ orderItems }: { orderItems?: Array<Record<string, any>> }) {
    const [recommendations, setRecommendations] = useState<Product[]>([]);
    const [trending, setTrending] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                // Determine user's recent shopping behavior from their order
                const categories = orderItems 
                    ? [...new Set(orderItems.map(item => item.product?.category?.slug || item.product?.category).filter(Boolean))]
                    : [];

                const productNames = orderItems
                    ? orderItems.map(item => item.product_name || item.product?.name).filter(Boolean)
                    : [];

                let recResults: Product[] = [];
                const orderItemIds = orderItems?.map(item => item.product?.id) || [];

                // 1. Ultra-Smart Match: Search by Brand/Keyword (Usually the first word of the product name)
                if (productNames.length > 0) {
                    // Extract the first word of the first item (typically the brand name like "Gucci", "Nike", etc.)
                    const mainKeyword = productNames[0].split(' ')[0];
                    if (mainKeyword && mainKeyword.length > 2) {
                        try {
                            const searchResponse = await productsAPI.list({ search: mainKeyword, limit: 12 });
                            const searchHits = searchResponse.data.results || [];
                            recResults = searchHits.filter((p: Product) => !orderItemIds.includes(p.id));
                        } catch (e) {
                            console.error("Smart keyword search failed", e);
                        }
                    }
                }

                // 2. Category Match: If keyword match didn't yield enough results, fill with same-category items
                if (recResults.length < 4 && categories.length > 0) {
                    const recResponse = await productsAPI.list({ category: categories[0], limit: 8 });
                    const catResults = recResponse.data.results || [];
                    
                    const existingIds = new Set(recResults.map(p => p.id));
                    const validCatHits = catResults.filter((p: Product) => !existingIds.has(p.id) && !orderItemIds.includes(p.id));
                    recResults = [...recResults, ...validCatHits];
                }

                // 3. Global Fallback: If still not enough, fetch random popular items
                if (recResults.length < 4) {
                    const fallbackResponse = await productsAPI.list({ limit: 12 });
                    const fallbackResults = fallbackResponse.data.results || [];
                    
                    const existingIds = new Set(recResults.map(p => p.id));
                    const validFallbacks = fallbackResults.filter((p: Product) => !existingIds.has(p.id) && !orderItemIds.includes(p.id));
                    recResults = [...recResults, ...validFallbacks];
                }
                
                // Shuffle to keep it fresh and pick 10
                const shuffledRec = recResults.sort(() => 0.5 - Math.random()).slice(0, 10);
                setRecommendations(shuffledRec);

                // Fetch trending/featured for "Viewed by Most"
                const trendResponse = await productsAPI.list({ featured: 'true', limit: 10 });
                setTrending(trendResponse.data.results || []);
            } catch (error) {
                console.error("Failed to fetch success page recommendations", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!isLoading && recommendations.length === 0 && trending.length === 0) return null;

    return (
        <div className="-mx-4 sm:mx-0 sm:rounded-xl overflow-hidden border-y sm:border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            <ProductRail title="You might also like" products={recommendations as unknown as RailProduct[]} />
            <ProductRail title="Popular with other shoppers" products={trending as unknown as RailProduct[]} />
        </div>
    );
}
