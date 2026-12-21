import { siteConfig } from '@/config/site';
import { cache } from 'react';

const API_BASE_URL = siteConfig.apiUrl;

/**
 * Checks if Next.js is currently in the build / static-generation phase.
 * Supports package.json cross-env NEXT_IS_BUILDING and Next.js internal NEXT_PHASE.
 */
const isBuilding = () => process.env.NEXT_IS_BUILDING === 'true' || process.env.NEXT_PHASE === 'phase-production-build';

/**
 * Robust fetch with timeout and retry logic for Render's Cold Starts
 */
async function fetchWithRetry(url: string, options: RequestInit = {}, retries = 1) {
    const timeout = 12000; // 12 seconds timeout (avoids Vercel SSR 15-30s gateway timeout)
    
    for (let i = 0; i <= retries; i++) {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        
        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal,
            });
            clearTimeout(id);
            
            if (response.ok) return response;
            
            // If it's a 5xx error, it might be a transient deployment issue, so retry
            if (response.status >= 500 && i < retries) {
                console.warn(`[SSR] Retry ${i + 1} for ${url} (Status: ${response.status})`);
                await new Promise(resolve => setTimeout(resolve, 2000 * (i + 1))); // Exponential backoff
                continue;
            }
            
            return response;
        } catch (err) {
            clearTimeout(id);
            const errorObj = err as Error;
            if (errorObj.name === 'AbortError') {
                console.error(`[SSR] Fetch timeout for ${url}`);
            } else {
                console.error(`[SSR] Fetch error for ${url}:`, errorObj.message);
            }
            
            if (i < retries) {
                console.warn(`[SSR] Retrying ${url}... (${i + 1}/${retries})`);
                await new Promise(resolve => setTimeout(resolve, 3000));
                continue;
            }
            throw err;
        }
    }
    throw new Error(`Failed to fetch ${url} after ${retries} retries`);
}

export async function getProducts(params: Record<string, string> = {}, revalidate = 86400) {
    try {
        const queryParams = { is_vendor: 'false', ...params };
        const queryString = new URLSearchParams(queryParams).toString();
        const url = `${API_BASE_URL}/products/?${queryString}`;

        const res = await fetchWithRetry(url, {
            next: { revalidate }, // Configurable revalidation (defaults to 24h)
        });

        if (!res.ok) {
            throw new Error(`Failed to fetch products: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        
        // Gatekeeper: Purge test artifacts & mock items from all feeds
        if (data.results) {
            const originalCount = data.results.length;
            data.results = data.results.filter((product: { name?: string; slug?: string; image?: string; is_discreet?: boolean }) => {
                const name = (product.name || '').toLowerCase();
                const slug = (product.slug || '').toLowerCase();
                const isTestProduct = name.includes('test') || slug.includes('test') || name === 'shoe' || slug === 'shoe';
                
                // Exclude if it's a test placeholder OR if it's a discreet item
                if (isTestProduct || product.is_discreet) return false;
                if (process.env.NODE_ENV === 'production' && !product.image) return false;

                // Catalog Isolation Guardrails:
                if (queryParams.is_vendor === 'true') {
                    // Local Market: In-stock only, zero pre-orders, zero out-of-stock
                    const p = product as any;
                    const isPreorder = p.is_preorder || p.preorder_status === 'PREORDER';
                    const isOutOfStock = p.status === 'OUT_OF_STOCK' || p.stock_quantity === 0;
                    if (isPreorder || isOutOfStock || p.preorder_status !== 'READY_TO_SHIP') return false;
                } else if (queryParams.is_vendor === 'false') {
                    // Preorder Store: China factory / Admin pre-orders only, zero third-party vendor stock
                    const p = product as any;
                    if (p.vendor && !p.is_staff && !p.vendor_is_staff) return false;
                }

                return true;
            });
            
            if (data.results.length !== originalCount) {
                console.log(`[SSR] Archive Filter: Purged ${originalCount - data.results.length} test artifacts from the feed.`);
            }
        }

        return data;
    } catch (error) {
        console.error("Error fetching products:", error);
        return { count: 0, results: [] };
    }
}

export async function getProductPreviews(params: Record<string, string> = {}, revalidate = 86400) {
    try {
        const queryParams = { is_vendor: 'false', ...params };
        const queryString = new URLSearchParams(queryParams).toString();
        const url = `${API_BASE_URL}/products/preview/?${queryString}`;

        const res = await fetchWithRetry(url, {
            next: { revalidate },
        });

        if (!res.ok) {
            throw new Error(`Failed to fetch product previews: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        
        // Final Gatekeeper: Archive Exclusion Filter
        if (process.env.NODE_ENV === 'production' && data.results) {
            data.results = data.results.filter((product: { name?: string; image?: string; is_discreet?: boolean }) => {
                const name = (product.name || '').toLowerCase();
                const hasImage = !!product.image;
                const isTestProduct = name === 'shoe' || name === 'test';
                return !isTestProduct && hasImage && !product.is_discreet;
            });
        }

        return data;
    } catch (error) {
        console.error("Error fetching product previews:", error);
        if (isBuilding()) {
            return { count: 0, results: [] };
        }
        throw error;
    }
}

export async function getFeaturedProducts() {
    return getProducts({
        featured: 'true',
        limit: '10',
        ordering: '-created_at'
    });
}

export async function getRecentProducts(limit = 20) {
    return getProducts({
        limit: limit.toString(),
        ordering: '-created_at'
    });
}

export async function getVendorMarketplaceProducts(limit = 50) {
    return getProducts({
        limit: limit.toString(),
        ordering: '-created_at',
        is_vendor: 'true',
        status: 'READY_TO_SHIP'
    }, 36000); // was 60s, which forced /market into 1-minute ISR
}

export async function getAvailableProducts(limit = 10) {
    return getProducts({
        status: 'READY_TO_SHIP',
        limit: limit.toString(),
        ordering: '-created_at'
    });
}

export async function getCategories(revalidate = 36000) {
    try {
        const res = await fetchWithRetry(`${API_BASE_URL}/products/categories/`, {
            next: { revalidate }
        });
        if (!res.ok) {
            throw new Error(`Failed to fetch categories: ${res.status} ${res.statusText}`);
        }
        const data = await res.json();
        const cats = data.results || data;
        return Array.isArray(cats)
            ? cats.filter((cat: any) => cat.is_active !== false && !cat.slug?.includes('test') && !cat.name?.toLowerCase().includes('test'))
            : [];
    } catch (error) {
        console.error("Error fetching categories:", error);
        if (isBuilding()) {
            return [];
        }
        throw error;
    }
}

export async function getCategory(slug: string) {
    try {
        const res = await fetchWithRetry(`${API_BASE_URL}/products/categories/`, {
            next: { revalidate: 36000 } // was 60s, which forced every category page into 1-minute ISR
        });
        if (!res.ok) {
            throw new Error(`Failed to fetch categories for category lookup: ${res.status} ${res.statusText}`);
        }
        const data = await res.json();
        const categories = data.results || data;
        return categories.find((cat: { slug: string }) => cat.slug === slug) || null;
    } catch (error) {
        console.error(`Error fetching category ${slug}:`, error);
        if (isBuilding()) {
            return null;
        }
        throw error;
    }
}

export type ProductFetchResult = {
    product: any | null;
    notFound: boolean;
};

export const getProductWithStatus = cache(async (slug: string): Promise<ProductFetchResult> => {
    const url = `${API_BASE_URL}/products/${slug}/`;
    try {
        const res = await fetchWithRetry(url, {
            next: { revalidate: 604800 } // price/stock refresh client-side on mount
        });

        if (res.status === 404) {
            return { product: null, notFound: true };
        }

        if (!res.ok) {
            console.error(`[SSR] Non-OK status fetching product ${slug}: ${res.status}`);
            return { product: null, notFound: false };
        }

        const data = await res.json();
        return { product: data, notFound: false };
    } catch (e) {
        console.error(`[SSR] Exception fetching product ${slug}:`, e);
        // On network failure / timeout / build time, this is NOT a 404.
        // Returning notFound: false allows client-side hydration to fetch without baking in a permanent 404.
        return { product: null, notFound: false };
    }
});

export const getProduct = cache(async (slug: string) => {
    const { product } = await getProductWithStatus(slug);
    return product;
});

export async function getProductMetadata(slug: string) {
    try {
        const fullProduct = await getProduct(slug);
        if (fullProduct) return fullProduct;
    } catch (e) {
        console.error(`[SSR] Error during primary metadata fetch for ${slug}:`, e);
        if (isBuilding()) {
            // continue
        } else {
            throw e;
        }
    }

    const url = `${API_BASE_URL}/products/preview/?slug=${slug}`;
    try {
        const res = await fetchWithRetry(url, { next: { revalidate: 604800 } });
        if (res.status === 404) return null;
        if (!res.ok) {
            throw new Error(`Failed to fetch product metadata preview: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        const previewItem = data.results && data.results.length > 0 ? data.results[0] : null;

        if (previewItem) {
            return {
                id: previewItem.id,
                name: previewItem.name,
                slug: previewItem.slug,
                price: previewItem.price,
                image: previewItem.image,
                description: previewItem.description || "Log in to see full product details, pricing, and availability.",
                is_preview: true
            };
        }
    } catch (e) {
        console.error(`[SSR] Exception fetching preview fallback for ${slug}:`, e);
        if (isBuilding()) {
            return null;
        }
        throw e;
    }

    return null;
}

export async function getVendor(slug: string) {
    const url = `${API_BASE_URL}/vendors/${slug}/`;
    try {
        const res = await fetchWithRetry(url, { next: { revalidate: 86400 } });
        if (res.status === 404) return null;
        if (!res.ok) {
            throw new Error(`Failed to fetch vendor ${slug}: ${res.status} ${res.statusText}`);
        }
        return await res.json();
    } catch (e) {
        console.error(`[SSR] Exception fetching vendor ${slug}:`, e);
        if (isBuilding()) {
            return null;
        }
        throw e;
    }
}

export async function getAllVendors() {
    const url = `${API_BASE_URL}/vendors/`;
    try {
        const res = await fetchWithRetry(url, { next: { revalidate: 86400 } });
        if (!res.ok) {
            throw new Error(`Failed to fetch all vendors: ${res.status} ${res.statusText}`);
        }
        const data = await res.json();
        return data.results || data;
    } catch (e) {
        console.error("[SSR] Exception fetching all vendors:", e);
        if (isBuilding()) {
            return [];
        }
        throw e;
    }
}

export async function getHeroBanners() {
    const url = `${API_BASE_URL}/products/banners/`;
    try {
        const res = await fetchWithRetry(url, {
            next: { revalidate: 86400 }
        });

        if (!res.ok) {
            throw new Error(`Failed to fetch banners: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        return data.results || data || [];
    } catch (e) {
        console.error("[SSR] Exception fetching banners:", e);
        if (isBuilding()) {
            return [];
        }
        throw e;
    }
}

export async function getDeliveryPhotos(category?: string) {
    let url = `${API_BASE_URL}/products/delivery-photos/`;
    if (category) {
        url += `?category=${category}`;
    }
    try {
        const res = await fetchWithRetry(url, {
            next: { revalidate: 86400 } // Revalidate every 24 hours
        });

        if (!res.ok) {
            throw new Error(`Failed to fetch delivery photos: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        return data.results || data || [];
    } catch (e) {
        console.error(`[SSR] Exception fetching delivery photos for category ${category}:`, e);
        if (isBuilding()) {
            return [];
        }
        return [];
    }
}

export async function getLatestReviews() {
    const url = `${API_BASE_URL}/products/reviews/latest/`;
    try {
        const res = await fetchWithRetry(url, {
            next: { revalidate: 604800 } // Revalidate every 7 days to preserve Vercel Free Tier
        });

        if (!res.ok) {
            throw new Error(`Failed to fetch latest reviews: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        return data.results || data || [];
    } catch (e) {
        console.error("[SSR] Exception fetching latest reviews:", e);
        if (isBuilding()) {
            return [];
        }
        return [];
    }
}

export const getAgentPricing = cache(async (agentSlug?: string) => {
    let url = `${API_BASE_URL}/checkers/pricing/`;
    if (agentSlug) {
        url += `?agent_slug=${agentSlug}`;
    }
    try {
        const res = await fetchWithRetry(url, {
            next: { revalidate: 86400 } // 24 hours edge cache to preserve Vercel free tier and ensure sub-second TTFB
        }, 1);
        if (!res.ok) {
            throw new Error(`Failed to fetch agent pricing: ${res.status}`);
        }
        return await res.json();
    } catch (e) {
        console.error(`[SSR] Exception fetching agent pricing for ${agentSlug}:`, e);
        if (isBuilding()) {
            return null;
        }
        return null;
    }
});

export async function getActiveCollections(revalidate = 86400) {
    const url = `${API_BASE_URL}/products/collections/`;
    try {
        const res = await fetchWithRetry(url, {
            next: { revalidate }
        });
        if (!res.ok) {
            return [];
        }
        const data = await res.json();
        return Array.isArray(data) ? data : data.results || [];
    } catch (e) {
        console.error("[SSR] Exception fetching active collections:", e);
        return [];
    }
}