'use client';

/**
 * What this shopper has done on the platform, all kept in their browser:
 * recently viewed products, recent searches and wishlist. Shared by the
 * personalised homepage sections so they make the same (cached) requests.
 */
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsAPI } from '@/lib/api';
import { useWishlistStore } from '@/stores/wishlistStore';
import { readRecentSearches } from '@/lib/recentSearches';
import type { TileProduct } from './DealTile';

export interface ViewedProduct extends TileProduct {
    category?: { slug?: string; name?: string } | string;
    category_name?: string;
}

type Category = { id: string; slug: string; name: string };

const readViewed = (): ViewedProduct[] => {
    try { return JSON.parse(localStorage.getItem('recently_viewed') || '[]'); } catch { return []; }
};

export const fetchProducts = async (params: Record<string, string>) => {
    const res = await productsAPI.list({ is_vendor: 'false', limit: '12', ...params });
    return (res.data?.results || []) as ViewedProduct[];
};

/** Same key + function everywhere, so each list is fetched once per visit. */
export function usePicks(params: Record<string, string> | null) {
    return useQuery({
        queryKey: ['home-picks', params],
        queryFn: () => fetchProducts(params!),
        enabled: !!params,
        staleTime: 1000 * 60 * 5,
    });
}

export function useCategories() {
    const { data } = useQuery({
        queryKey: ['product-categories'],
        queryFn: async () => {
            const res = await productsAPI.categories();
            return res.data?.results || res.data || [];
        },
        staleTime: 1000 * 60 * 60,
    });
    return useMemo(() => (Array.isArray(data) ? data as Category[] : []), [data]);
}

export function categoryOf(p: ViewedProduct | undefined, byId: Map<string, Category>) {
    const c = p?.category;
    if (!c) return undefined;
    if (typeof c === 'object') return c.slug ? { slug: c.slug, name: c.name || p?.category_name || '' } : undefined;
    const hit = byId.get(String(c));
    return hit ? { slug: hit.slug, name: hit.name } : undefined;
}

/** The shopper's signals. Empty until mounted (localStorage is browser-only). */
export function useSignals() {
    const wishlist = useWishlistStore(s => s.items) as unknown as ViewedProduct[];
    const categories = useCategories();
    const [local, setLocal] = useState<{ viewed: ViewedProduct[]; search?: string } | null>(null);

    useEffect(() => {
        setLocal({ viewed: readViewed(), search: readRecentSearches()[0] });
    }, []);

    return useMemo(() => {
        const byId = new Map(categories.map(c => [String(c.id), c]));
        const viewed = local?.viewed || [];
        const viewedCat = categoryOf(viewed[0], byId);
        const wishCat = categoryOf(wishlist[wishlist.length - 1], byId);
        return {
            ready: !!local,
            viewed,
            search: local?.search,
            viewedCat,
            wishCat: wishCat && wishCat.slug !== viewedCat?.slug ? wishCat : undefined,
            byId,
        };
    }, [local, wishlist, categories]);
}

export interface ViewedGroup { slug: string; name: string; count: number; latest: ViewedProduct }

/** Categories the shopper has been browsing, in the order they last looked, with how many items they viewed in each. */
export function useViewedGroups() {
    const signals = useSignals();
    const { viewed, byId } = signals;
    const groups = useMemo(() => {
        const map = new Map<string, ViewedGroup>();
        for (const p of viewed) {
            const cat = categoryOf(p, byId);
            if (!cat || !p.image) continue;
            const g = map.get(cat.slug);
            if (g) g.count++;
            else map.set(cat.slug, { slug: cat.slug, name: cat.name, count: 1, latest: p });
        }
        return [...map.values()];
    }, [viewed, byId]);
    return { ...signals, groups };
}
