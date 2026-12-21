/**
 * London's Imports - Product Grid
 * Hardened for WCAG 'Understandable' & 'Operable' Compliance
 */
'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { productsAPI } from '@/lib/api';
import { siteConfig } from '@/config/site';
import ProductCard from '@/components/ProductCard';
import SkeletonCard from '@/components/SkeletonCard';
import { trackViewItemList, trackViewSearchResults } from '@/lib/analytics';
import { useEffect, useRef, useTransition, useMemo } from 'react';
import { Zap, ArrowRight, Search, ListFilter, Loader2 } from 'lucide-react';

interface Category {
    id: number | string;
    name: string;
    slug: string;
    parent?: string | number | null;
    parent_slug?: string | null;
    parent_name?: string | null;
}

interface Product {
    id: string;
    name: string;
    slug: string;
    price: number;
    image: string;
    category?: Category;
    status?: string;
}

interface ProductGridProps {
    initialProducts?: Product[];
    initialCount?: number;
    initialHasNext?: boolean;
    categories?: Category[];
    initialSearch?: string;
    initialCategory?: string;
    initialFeatured?: boolean;
    initialStatus?: string;
    initialOrdering?: string;
    vendorSlug?: string;
    hideFilters?: boolean;
}

export default function ProductGrid({
    initialProducts = [],
    initialCount,
    initialHasNext,
    categories = [],
    initialSearch = '',
    initialCategory = '',
    initialFeatured = false,
    initialStatus = '',
    initialOrdering = 'price',
    vendorSlug = '',
    hideFilters = false
}: ProductGridProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const [, startTransition] = useTransition();

    // Derived state from URL - always reactive
    const category = searchParams.get('category') || initialCategory;
    const status = searchParams.get('status') || initialStatus;
    const search = searchParams.get('search') || initialSearch;
    const featured = searchParams.get('featured') === 'true' || initialFeatured;
    const minPrice = searchParams.get('min_price') ?? '';
    const maxPrice = searchParams.get('max_price') ?? '';
    const ordering = searchParams.get('ordering') || initialOrdering;
 
    // Client-side category synchronization to ensure latest taxonomy is always rendered
    const { data: dynamicCategories } = useQuery<Category[]>({
        queryKey: ['categories'],
        queryFn: async () => {
            const res = await productsAPI.categories();
            const raw = res.data;
            const list = Array.isArray(raw) ? raw : (raw?.results || []);
            return list.filter((c: Category & { is_active?: boolean }) => c.is_active !== false && !c.slug?.includes('test'));
        },
        initialData: categories,
        staleTime: 60 * 1000,
    });

    const effectiveCategories = (dynamicCategories && dynamicCategories.length > 0) ? dynamicCategories : categories;

    // Amazon-Standard Department & Subcategory Hierarchy
    const parentCategories = useMemo(() => {
        const parents = effectiveCategories.filter(c => !c.parent && !c.parent_slug);
        return parents.length > 0 ? parents : effectiveCategories;
    }, [effectiveCategories]);

    const activeParent = useMemo(() => {
        if (!category) return null;
        const current = effectiveCategories.find(c => c.slug === category);
        if (!current) return null;
        if (!current.parent && !current.parent_slug) return current;
        return effectiveCategories.find(c => c.slug === current.parent_slug || (c.id && c.id === current.parent)) || null;
    }, [category, effectiveCategories]);

    const activeSubcategories = useMemo(() => {
        if (!activeParent) return [];
        return effectiveCategories.filter(c => c.parent_slug === activeParent.slug || (c.parent && c.parent === activeParent.id));
    }, [activeParent, effectiveCategories]);

    // Advanced Pagination Logic: Infinite Batching
    const PAGE_SIZE = 50;

    const isDefaultFilterState = !search && !minPrice && !maxPrice && !vendorSlug &&
        (category === initialCategory) && (status === initialStatus) && (ordering === initialOrdering) &&
        (featured === initialFeatured);
    
    const { 
        data: infiniteData, 
        fetchNextPage, 
        hasNextPage: queryHasNextPage, 
        isFetchingNextPage, 
        isLoading 
    } = useInfiniteQuery({
        queryKey: ['products-paginated', category, status, search, featured, minPrice, maxPrice, vendorSlug, ordering],
        queryFn: ({ pageParam = 1 }) => productsAPI.list({
            category,
            status,
            search,
            featured,
            min_price: minPrice,
            max_price: maxPrice,
            vendor: vendorSlug,
            ordering,
            limit: PAGE_SIZE,
            page: pageParam
        }).then(res => res.data),
        initialPageParam: 1,
        getNextPageParam: (lastPage, allPages) => {
            // Check if there are more results based on the 'next' URL from backend
            return lastPage.next ? allPages.length + 1 : undefined;
        },
        initialData: isDefaultFilterState && initialProducts.length > 0 ? {
            pages: [{
                results: initialProducts,
                count: initialCount ?? initialProducts.length,
                next: (initialHasNext ?? (initialProducts.length >= PAGE_SIZE)) ? 'page=2' : null,
            }],
            pageParams: [1]
        } : undefined,
    });

    const hasNextPage = infiniteData 
        ? queryHasNextPage 
        : (initialHasNext ?? (initialProducts.length >= PAGE_SIZE));

    // Helpers
    const updateSearch = (paramsToUpdate: Record<string, string>) => {
        const params = new URLSearchParams(searchParams.toString());
        Object.entries(paramsToUpdate).forEach(([name, value]) => {
            if (value) {
                params.set(name, value);
            } else {
                params.delete(name);
            }
        });
        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`, { scroll: false });
        });
    };

    const clearFilters = () => {
        startTransition(() => {
            if (pathname?.includes('/products/category/')) {
                router.push('/products', { scroll: false });
            } else {
                router.push(pathname || '/products', { scroll: false });
            }
        });
    };

    const products = infiniteData 
        ? infiniteData.pages.flatMap(page => page.results || page) 
        : initialProducts;

    const totalCount = infiniteData?.pages?.[0]?.count ?? initialCount;

    // GA4 Tracking
    const lastTrackedParams = useRef('');
    useEffect(() => {
        if (!isLoading && products.length > 0) {
            const currentParams = `${category}-${status}-${search}-${featured}-${vendorSlug}`;
            if (lastTrackedParams.current !== currentParams) {
                let listName = 'General Product List';
                if (category) listName = `Category: ${category}`;
                if (featured) listName = 'Featured Products';
                if (status === 'READY_TO_SHIP') listName = 'Available';
                if (vendorSlug) listName = `Vendor: ${vendorSlug}`;

                trackViewItemList(products, listName);
                if (search) trackViewSearchResults(search as string, products.length, products);
                lastTrackedParams.current = currentParams;
            }
        }
    }, [products, isLoading, category, status, search, featured, vendorSlug]);

    return (
        <div className="flex flex-col lg:flex-row gap-16 pt-2 pb-12 md:py-12">
            {/* 1. MINIMALIST SIDEBAR (Editorial Pro) */}
            {!hideFilters && (
                <aside className="hidden lg:block w-72 shrink-0 space-y-16 sticky top-32 self-start max-h-[calc(100vh-160px)] overflow-y-auto no-scrollbar pr-4">
                    
                    {/* Search Registry Hardened for Understandability */}
                    <div className="pb-10 border-b border-border-standard group">
                        <label 
                            htmlFor="grid-search"
                            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.4em] text-content-secondary opacity-40 group-focus-within:opacity-100 transition-opacity mb-6"
                        >
                            <Search className="w-3 h-3" />
                            Search Collection
                        </label>
                        <div className="relative">
                            <input
                                id="grid-search"
                                type="text"
                                placeholder="FIND PIECE..."
                                defaultValue={search}
                                onBlur={(e) => updateSearch({ search: e.target.value })}
                                onKeyDown={(e) => { if (e.key === 'Enter') updateSearch({ search: (e.target as HTMLInputElement).value }); }}
                                className="w-full bg-transparent border-b border-border-standard focus:border-brand-emerald rounded-none text-xs font-bold uppercase tracking-widest py-2 outline-none transition-all placeholder:opacity-20 text-content-primary institutional-focus"
                            />
                        </div>
                    </div>

                    {/* Collections / Departments */}
                    <div className="pb-10 border-b border-border-standard">
                        <h3 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.4em] text-slate-500 dark:text-slate-400 mb-6">
                            <ListFilter className="w-3 h-3" />
                            Departments
                        </h3>
                        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1 no-scrollbar">
                            <button
                                onClick={() => updateSearch({ category: '' })}
                                className={`block w-full text-left text-[11px] font-bold uppercase tracking-widest transition-all institutional-focus rounded-sm py-1.5 ${!category ? 'text-brand-emerald border-l-2 border-brand-emerald pl-4' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:pl-2 pl-0'}`}
                            >
                                All Departments
                            </button>
                            {parentCategories.map((cat: Category) => {
                                const isSelected = category === cat.slug;
                                const isParentActive = activeParent?.slug === cat.slug;
                                const children = effectiveCategories.filter(c => c.parent_slug === cat.slug || (c.parent && c.parent === cat.id));

                                return (
                                    <div key={cat.id} className="space-y-1">
                                        <button
                                            onClick={() => updateSearch({ category: cat.slug })}
                                            className={`block w-full text-left text-[11px] font-bold uppercase tracking-widest transition-all institutional-focus rounded-sm py-1.5 ${isSelected || isParentActive ? 'text-brand-emerald border-l-2 border-brand-emerald pl-4 font-black' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:pl-2 pl-0'}`}
                                        >
                                            {cat.name}
                                        </button>

                                        {/* Subcategories (Indented drilldown if this parent or its child is active) */}
                                        {isParentActive && children.length > 0 && (
                                            <div className="pl-3 ml-2 border-l border-border-standard space-y-1 py-1">
                                                {children.map(subCat => (
                                                    <button
                                                        key={subCat.id}
                                                        onClick={() => updateSearch({ category: subCat.slug })}
                                                        className={`block w-full text-left text-[10px] tracking-wider transition-all institutional-focus py-1 ${category === subCat.slug ? 'text-brand-emerald font-bold pl-2 border-l-2 border-brand-emerald' : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 pl-1'}`}
                                                    >
                                                        {subCat.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Pipeline / Status - Hardened Labels */}
                    <div className="pb-10 border-b border-border-standard">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500 dark:text-slate-400 mb-8">Order Status</h3>
                        <div className="space-y-4">
                            {[
                                { label: 'All Items', value: '' },
                                { label: 'Pre-order', value: 'PREORDER' },
                                { label: 'Closing Soon', value: 'CLOSING_SOON' },
                                { label: 'Available', value: 'READY_TO_SHIP' },
                            ].map((s) => (
                                <button
                                    key={s.value}
                                    onClick={() => updateSearch({ status: s.value })}
                                    className={`block w-full text-left text-[11px] font-bold uppercase tracking-widest transition-all institutional-focus rounded-sm py-1.5 ${status === s.value ? 'text-brand-emerald border-l-2 border-brand-emerald pl-4' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:pl-2 pl-0'}`}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Valuation (Price Range) - Hardened Labels & Links */}
                    <div>
                        <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-500 dark:text-slate-400 mb-8">Price Range (GHS)</h3>
                        <div className="flex items-center gap-4">
                            <div className="flex-1">
                                <label htmlFor="price-min" className="sr-only">Minimum Price</label>
                                <input
                                    id="price-min"
                                    type="number"
                                    placeholder="MIN"
                                    defaultValue={minPrice}
                                    onBlur={(e) => updateSearch({ min_price: e.target.value })}
                                    className="w-full bg-transparent border-b border-border-standard focus:border-brand-emerald rounded-none text-xs font-bold py-1 outline-none transition-colors text-content-primary institutional-focus"
                                />
                            </div>
                            <span className="text-content-secondary opacity-20" aria-hidden="true">/</span>
                            <div className="flex-1">
                                <label htmlFor="price-max" className="sr-only">Maximum Price</label>
                                <input
                                    id="price-max"
                                    type="number"
                                    placeholder="MAX"
                                    defaultValue={maxPrice}
                                    onBlur={(e) => updateSearch({ max_price: e.target.value })}
                                    className="w-full bg-transparent border-b border-border-standard focus:border-brand-emerald rounded-none text-xs font-bold py-1 outline-none transition-colors text-content-primary institutional-focus"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Reset Action */}
                    <button
                        onClick={clearFilters}
                        className="w-full pt-10 text-[9px] font-black uppercase tracking-[0.4em] text-content-secondary opacity-20 hover:opacity-100 hover:text-brand-emerald transition-all text-left institutional-focus rounded-sm"
                    >
                        [ Reset Filters ]
                    </button>
                </aside>
            )}

            {/* 2. PRODUCT GRID (Editorial Layout) */}
            <main className="flex-1" id="main-content">
                {/* Mobile Collections Bar */}
                {!hideFilters && (
                    <div className="lg:hidden mb-10 space-y-2.5">
                        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-border-standard">
                            <button
                                onClick={clearFilters}
                                className={`text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all institutional-focus px-3 py-1.5 rounded-full ${!category ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 text-content-secondary dark:bg-slate-800'}`}
                            >
                                All
                            </button>
                            {parentCategories.map((cat: Category) => {
                                const isParentActive = activeParent?.slug === cat.slug;
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => updateSearch({ category: cat.slug })}
                                        className={`text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all institutional-focus px-3 py-1.5 rounded-full ${isParentActive ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 text-content-secondary dark:bg-slate-800'}`}
                                    >
                                        {cat.name}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Secondary Subcategories Row for Active Department */}
                        {activeSubcategories.length > 0 && (
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                                <button
                                    onClick={() => activeParent && updateSearch({ category: activeParent.slug })}
                                    className={`text-[9px] font-bold uppercase tracking-wider whitespace-nowrap px-2.5 py-1 rounded-md border transition-colors ${category === activeParent?.slug ? 'border-brand-emerald text-brand-emerald bg-brand-emerald/10' : 'border-border-standard text-content-secondary'}`}
                                >
                                    All {activeParent?.name}
                                </button>
                                {activeSubcategories.map(subCat => (
                                    <button
                                        key={subCat.id}
                                        onClick={() => updateSearch({ category: subCat.slug })}
                                        className={`text-[9px] font-bold uppercase tracking-wider whitespace-nowrap px-2.5 py-1 rounded-md border transition-colors ${category === subCat.slug ? 'border-brand-emerald text-brand-emerald bg-brand-emerald/10' : 'border-border-standard text-content-secondary'}`}
                                    >
                                        {subCat.name}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Filter Breadcrumbs - Hardened for Robust Status Announcements */}
                {(category || status || search || minPrice || maxPrice) && (
                    <div 
                        className="flex flex-wrap items-center gap-3 mb-10 text-[10px] font-bold uppercase tracking-widest text-content-secondary opacity-40" 
                        role="status"
                        aria-live="polite"
                        aria-atomic="true"
                    >
                        <span>Active Filters:</span>
                        {category && <span className="text-content-primary border-b border-current">{category.toUpperCase()}</span>}
                        {status && <span className="text-content-primary border-b border-current">{status.replace("_", " ")}</span>}
                        {search && <span className="text-content-primary border-b border-current">&quot;{search}&quot;</span>}
                        <button onClick={clearFilters} className="ml-4 text-brand-emerald hover:text-content-primary transition-colors text-xs institutional-focus">[ × ]</button>
                    </div>
                )}

                {/* Minimalist Grid Toolbar: Count & Sort */}
                <div className="flex items-center justify-between gap-2 sm:gap-4 mb-8 pb-4 border-b border-border-standard">
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-[0.25em] text-content-secondary opacity-60 whitespace-nowrap shrink-0">
                        {totalCount && totalCount > products.length 
                            ? `Showing ${products.length} of ${totalCount} Pieces`
                            : products.length > 0 
                                ? `${products.length} Pieces Available` 
                                : ''}
                    </span>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <label htmlFor="grid-sort" className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-content-secondary opacity-50 whitespace-nowrap">
                            Sort:
                        </label>
                        <select
                            id="grid-sort"
                            value={ordering}
                            onChange={(e) => updateSearch({ ordering: e.target.value })}
                            className="bg-transparent border-0 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-content-primary focus:outline-none cursor-pointer pr-1"
                        >
                            <option value="price" className="bg-surface text-content-primary">Price: Low to High</option>
                            <option value="-price" className="bg-surface text-content-primary">Price: High to Low</option>
                            <option value="-created_at" className="bg-surface text-content-primary">Newest Arrivals</option>
                            <option value="-reservations_count" className="bg-surface text-content-primary">Most Popular</option>
                        </select>
                    </div>
                </div>

                {/* The Grid */}
                {isLoading && !products.length ? (
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16">
                        {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)}
                    </div>
                ) : products.length > 0 ? (
                    <>
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-10 md:gap-x-8 md:gap-y-16 animate-fade-in">
                            {products.map((product: Product, index: number) => (
                                <ProductCard 
                                    key={product.id} 
                                    product={product} 
                                    priority={index < 6} 
                                    bare
                                />
                            ))}
                        </div>

                        {/* Pagination Action: The 'Load More' Rectangle */}
                        {hasNextPage && (
                            <div className="mt-20 flex justify-center border-t border-border-standard pt-20">
                                <button
                                    onClick={() => fetchNextPage()}
                                    disabled={isFetchingNextPage}
                                    className="w-full sm:w-80 h-16 border border-content-primary hover:bg-content-primary hover:text-surface transition-all duration-500 text-[10px] font-black uppercase tracking-[0.4em] flex items-center justify-center gap-4 group disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isFetchingNextPage ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>FETCHING PIECES...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>VIEW MORE PIECES</span>
                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        {!hasNextPage && products.length > PAGE_SIZE && (
                            <div className="mt-20 text-center py-10 opacity-20">
                                <p className="text-[9px] font-black uppercase tracking-[0.5em]">End of Collection</p>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="text-center py-40 bg-surface-card/50 border border-border-standard rounded-2xl">
                         <Zap className="w-10 h-10 text-content-secondary mx-auto mb-8 opacity-10" />
                         <h3 className="text-2xl font-serif font-bold text-content-primary mb-4">No results found.</h3>
                         <p className="text-xs text-content-secondary font-medium max-w-xs mx-auto leading-relaxed mb-10 opacity-60">
                            Our scouts are currently in the field. Let our shopping team find your specific piece directly.
                         </p>
                         <div className="flex justify-center">
                            <a
                                href={siteConfig.socials.concierge}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.4em] text-content-primary border-b-2 border-content-primary pb-2 hover:text-brand-emerald hover:border-brand-emerald transition-all institutional-focus group"
                            >
                                Find a Product for Me
                                <ArrowRight className="w-4 h-4 translate-x-0 group-hover:translate-x-2 transition-transform" />
                            </a>
                         </div>
                    </div>
                )}
            </main>
        </div>
    );
}
