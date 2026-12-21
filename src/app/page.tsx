import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Metadata } from 'next';

// ISR: Revalidate homepage every 60 seconds for fresh stock and pricing updates
export const revalidate = 36000; // 10 hours edge cache

export const metadata: Metadata = {
  title: "London's Imports | Global Sourcing & Shipping Center",
  description: "London’s Imports sources and curates products from global manufacturing markets and delivers them to customers in Ghana. Trusted by businesses across Ghana.",
  openGraph: {
    title: "London's Imports | Premium Global Sourcing & Shipping",
    description: "Secure, global sourcing and shipping service delivering directly to your door in Ghana. Pay with Momo, track your batch in real-time.",
    url: 'https://londonsimports.com',
    siteName: "London's Imports",
    images: [
      {
        url: 'https://londonsimports.com/og-home.jpg',
        width: 1200,
        height: 630,
        alt: "London's Imports - China to Ghana Shopping & Shipping Center",
      },
    ],
    locale: 'en_GH',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    site: '@londonsimports',
    creator: '@londonsimports',
  },
};

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { siteConfig } from '@/config/site';
import HeroSection from '@/components/home/HeroSection';
import TrustStrip from '@/components/home/TrustStrip';
import CategoryFeatureCards from '@/components/home/CategoryFeatureCards';
import ProductCarouselShelf from '@/components/home/ProductCarouselShelf';
import { HeroSkeleton } from '@/components/skeletons/HomeSkeletons';
import { getProducts, getActiveCollections } from '@/lib/fetchers';
import MobileHomeHero from '@/components/home/mobile/MobileHomeHero';
import { buildHeroCards } from '@/components/home/mobile/heroCards';
import RecommendedForYou from '@/components/home/mobile/RecommendedForYou';
import SeasonalFavourites, { seasonTitle } from '@/components/home/mobile/SeasonalFavourites';
import ShopYourWay from '@/components/home/mobile/ShopYourWay';
import WatchAndShop from '@/components/home/mobile/WatchAndShop';
import DiscoverFeed, { type Collage, type FeedProduct } from '@/components/home/mobile/DiscoverFeed';
import KeepShopping from '@/components/home/mobile/KeepShopping';
import { PriceGrid, ExploreCategories, ColourBlock } from '@/components/home/mobile/MoreToExplore';
import type { TileProduct } from '@/components/home/mobile/DealTile';


// Lazy load below-the-fold components to reduce initial bundle
const SEOAccordion = dynamic(() => import('@/components/home/SEOAccordion'));
const TrustSection = dynamic(() => import('@/components/home/TrustSection'), {
  loading: () => <div className="h-[400px] bg-surface animate-pulse" />,
});
import HomeSEOHeader from '@/components/home/HomeSEOHeader';
import { FaqSchema } from '@/components/seo/JsonLd';

export default async function HomePage() {
  // Fetch data for grids and carousels from local database categories
  const [
    fashionRes, bagsRes, lifestyleRes, kitchenRes,
    beautyRes, shoesRes, readyRes, featuredRes,
    trendingRes, newArrivalsRes, perfumesRes,
    activeCollections, under100Res, videoRes, stealsRes, appliancesRes
  ] = await Promise.all([
    getProducts({ category: 'womens-fashion', limit: '15' }).catch(() => ({ results: [] })),
    getProducts({ category: 'womens-bags-handbags', limit: '15' }).catch(() => ({ results: [] })),
    getProducts({ category: 'home-living', limit: '15' }).catch(() => ({ results: [] })),
    getProducts({ category: 'kitchen', limit: '15' }).catch(() => ({ results: [] })),
    getProducts({ category: 'beauty-personal-care', limit: '15' }).catch(() => ({ results: [] })),
    getProducts({ category: 'womens-heels', limit: '15' }).catch(() => ({ results: [] })),
    getProducts({ is_vendor: 'false', status: 'READY_TO_SHIP', limit: '10' }).catch(() => ({ results: [] })),
    getProducts({ featured: 'true', limit: '24' }).catch(() => ({ results: [] })),
    getProducts({ ordering: '-reservations_count', limit: '24' }).catch(() => ({ results: [] })),
    getProducts({ ordering: '-created_at', limit: '24' }).catch(() => ({ results: [] })),
    getProducts({ category: 'fragrances', limit: '15' }).catch(() => ({ results: [] })),
    getActiveCollections().catch(() => []),
    getProducts({ max_price: '100', ordering: '-reservations_count', limit: '12' }).catch(() => ({ results: [] })),
    getProducts({ has_video: 'true', ordering: '-created_at', limit: '12' }).catch(() => ({ results: [] })),
    getProducts({ category: 'womens-fashion', max_price: '150', ordering: '-reservations_count', limit: '9' }).catch(() => ({ results: [] })),
    getProducts({ category: 'home-appliances', ordering: '-reservations_count', limit: '8' }).catch(() => ({ results: [] }))
  ]);

  // Mobile hero cards. Built before the dedupe below, so the hero can repeat
  // products that also appear further down the page.
  const mobileHeroCards = buildHeroCards({
    ready: readyRes?.results || [],
    trending: trendingRes?.results || [],
    newest: newArrivalsRes?.results || [],
    featured: featuredRes?.results || [],
    collections: activeCollections || [],
    categories: [
      { slug: 'womens-fashion', title: "Women's fashion", products: fashionRes?.results || [] },
      { slug: 'beauty-personal-care', title: 'Beauty & skincare', products: beautyRes?.results || [] },
      { slug: 'womens-bags-handbags', title: 'Bags to love', products: bagsRes?.results || [] },
      { slug: 'kitchen', title: 'Kitchen upgrades', products: kitchenRes?.results || [] },
      { slug: 'fragrances', title: 'Perfumes', products: perfumesRes?.results || [] },
      { slug: 'womens-heels', title: 'Heels & shoes', products: shoesRes?.results || [] },
      { slug: 'home-living', title: 'Home & living', products: lifestyleRes?.results || [] },
      { slug: 'home-appliances', title: 'Home appliances', products: appliancesRes?.results || [] },
    ],
    under100: under100Res?.results || [],
    steals: stealsRes?.results || [],
    marketUrl: process.env.NODE_ENV === 'production' ? siteConfig.marketUrl : '/market',
  });

  // Mobile sections below the hero
  const withImage = (list: TileProduct[] = []) => list.filter(p => p?.image && p?.slug);
  // Skip the first few of each list: those already fill the category cards
  const twoFrom = (list: TileProduct[] = []) => { const l = withImage(list); return (l.length >= 6 ? l.slice(4) : l).slice(0, 2); };
  const under100 = withImage(under100Res?.results);
  const recFallback = [
    { id: 'popular', title: 'Popular in Ghana right now', href: '/products?ordering=-reservations_count', products: withImage(trendingRes?.results).slice(0, 4) },
    { id: 'under-100', title: 'Great finds under GH₵100', href: '/products?max_price=100', products: under100.slice(0, 4) },
    { id: 'fresh', title: 'Fresh from China', href: '/products?ordering=-created_at', products: withImage(newArrivalsRes?.results).slice(0, 4) },
  ].filter(c => c.products.length === 4);
  const seasonThemes = [
    { label: 'New year glow-up', href: '/products?category=beauty-personal-care', products: twoFrom(beautyRes?.results) },
    { label: 'Fresh start at home', href: '/products?category=home-living', products: twoFrom(lifestyleRes?.results) },
    { label: 'Party-ready heels', href: '/products?category=womens-heels', products: twoFrom(shoesRes?.results) },
    { label: 'Signature scents', href: '/products?category=fragrances', products: twoFrom(perfumesRes?.results) },
    { label: 'Bags for every outing', href: '/products?category=womens-bags-handbags', products: twoFrom(bagsRes?.results) },
    { label: 'Kitchen upgrade', href: '/products?category=kitchen', products: twoFrom(kitchenRes?.results) },
    { label: 'Gifts under GH₵100', href: '/products?max_price=100', products: under100.slice(4, 6) },
  ];
  // One product per tile, never the same product twice
  const wayUsed = new Set<string>();
  const firstUnused = (list: TileProduct[]) => {
    const p = list.find(x => !wayUsed.has(x.slug));
    if (p) wayUsed.add(p.slug);
    return p;
  };
  const wayTiles = [
    { label: 'Under GH₵100', href: '/products?max_price=100', product: firstUnused(under100) },
    { label: 'Most reserved', href: '/products?ordering=-reservations_count', product: firstUnused(withImage(trendingRes?.results)) },
    { label: 'New arrivals', href: '/products?ordering=-created_at', product: firstUnused(withImage(newArrivalsRes?.results)) },
  ];
  const videoProducts = withImage(videoRes?.results).filter(p => p.video);

  // "Discover products for you": what Ghana reserves most, mixed with the newest and our picks
  const discoverInitial: FeedProduct[] = [];
  {
    const lists = [trendingRes?.results, newArrivalsRes?.results, featuredRes?.results].map(l => withImage(l) as FeedProduct[]);
    const seen = new Set<string>();
    for (let i = 0; i < 24; i++) {
      for (const l of lists) {
        const p = l[i];
        if (p && !seen.has(p.slug)) { seen.add(p.slug); discoverInitial.push(p); }
      }
    }
  }
  // Themed collage cards inside the feed (images from deeper in each list, to avoid repeats)
  const imagesFrom = (list: TileProduct[] = []) => { const l = withImage(list); return (l.length >= 9 ? l.slice(6) : l).slice(0, 3).map(p => p.image!); };
  const discoverCollages: Collage[] = [
    { id: 'heels', label: 'Party-ready heels', href: '/products?category=womens-heels', color: '#9E1B4A', images: imagesFrom(shoesRes?.results) },
    { id: 'glow', label: 'Your glow-up kit', href: '/products?category=beauty-personal-care', color: '#0B5D43', images: imagesFrom(beautyRes?.results) },
    { id: 'scents', label: 'Scents they remember', href: '/products?category=fragrances', color: '#3E2A78', images: imagesFrom(perfumesRes?.results) },
    { id: 'home', label: 'Make home feel new', href: '/products?category=home-living', color: '#B4532A', images: imagesFrom(lifestyleRes?.results) },
  ].filter(c => c.images.length === 3);

  // Closing sections
  const lastOf = (list: TileProduct[] = []) => { const l = withImage(list); return l[Math.min(l.length - 1, 8)]?.image; };
  const exploreTiles = [
    { label: "Women's fashion", href: '/products?category=womens-fashion', image: lastOf(fashionRes?.results) },
    { label: 'Bags & handbags', href: '/products?category=womens-bags-handbags', image: lastOf(bagsRes?.results) },
    { label: 'Beauty & skincare', href: '/products?category=beauty-personal-care', image: lastOf(beautyRes?.results) },
    { label: 'Perfumes', href: '/products?category=fragrances', image: lastOf(perfumesRes?.results) },
    { label: 'Home & living', href: '/products?category=home-living', image: lastOf(lifestyleRes?.results) },
    { label: 'Kitchen', href: '/products?category=kitchen', image: lastOf(kitchenRes?.results) },
  ].filter((t): t is { label: string; href: string; image: string } => !!t.image);

  // Strict Global Deduplication Registry across the entire homepage
  const seenProductIds = new Set<string>();

  const isSeen = (item: any) => {
    if (!item) return true;
    if (item.id && seenProductIds.has(String(item.id))) return true;
    if (item.slug && seenProductIds.has(String(item.slug))) return true;
    return false;
  };

  const markSeen = (item: any) => {
    if (!item) return;
    if (item.id) seenProductIds.add(String(item.id));
    if (item.slug) seenProductIds.add(String(item.slug));
  };

  // Helper to extract strictly unique items for a section without fallback contamination
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getUniqueProducts = (items: any[], limit: number, allowSesa = false) => {
    const unique = [];
    for (const item of items || []) {
      const isSesa = item.slug === 'sesa-oil' || item.name?.toLowerCase().includes('sesa');
      if (!allowSesa && isSesa) {
        continue;
      }
      if (!isSeen(item)) {
        markSeen(item);
        unique.push(item);
        if (unique.length === limit) break;
      }
    }
    return unique;
  };

  // 1. Process Seasonal / Curated Collections (Christmas Gift Sets, Holiday Footwear & Bags, etc.)
  // We register seasonal products first so these hand-picked collections show their curated items
  const seasonalCollections = (activeCollections || []).map((collection: any) => {
    const uniqueItems: any[] = [];
    for (const p of collection.products || []) {
      if (!isSeen(p) && p.slug !== 'sesa-oil' && !p.name?.toLowerCase().includes('sesa')) {
        markSeen(p);
        uniqueItems.push(p);
      }
    }
    return {
      ...collection,
      products: uniqueItems
    };
  }).filter((c: any) => c.products.length > 0);

  // 2. Category Feature Cards (Group 1: Fashion, Bags, Home, Kitchen)
  const group1Cards = [
    {
      title: "Shop Fashion for less",
      products: getUniqueProducts(fashionRes?.results, 4),
      linkText: "See all fashion",
      linkHref: "/products?category=womens-fashion"
    },
    {
      title: "Explore Bags collection",
      products: getUniqueProducts(bagsRes?.results, 4),
      linkText: "See all bags",
      linkHref: "/products?category=womens-bags-handbags"
    },
    {
      title: "Home & Lifestyle",
      products: getUniqueProducts(lifestyleRes?.results, 4),
      linkText: "See all home & lifestyle",
      linkHref: "/products?category=home-living"
    },
    {
      title: "Kitchen & Dining",
      products: getUniqueProducts(kitchenRes?.results, 4),
      linkText: "See all kitchen",
      linkHref: "/products?category=kitchen"
    }
  ];

  // 3. Category Feature Cards (Group 2: Beauty, Shoes, Perfumes, Instant Availability)
  const group2Cards = [
    {
      title: "Level up your beauty",
      products: getUniqueProducts(beautyRes?.results, 4),
      linkText: "See all beauty",
      linkHref: "/products?category=beauty-personal-care"
    },
    {
      title: "Heels & Shoes",
      products: getUniqueProducts(shoesRes?.results, 4),
      linkText: "See all heels & shoes",
      linkHref: "/products?category=womens-heels"
    },
    {
      title: "Arabian Perfumes",
      products: getUniqueProducts(perfumesRes?.results, 4),
      linkText: "See all perfumes",
      linkHref: "/products?category=fragrances"
    },
    {
      title: "Instant Availability",
      products: getUniqueProducts(
        (readyRes?.results?.length ? readyRes.results : [
          ...(beautyRes?.results || []),
          ...(featuredRes?.results || []),
          ...(trendingRes?.results || []),
          ...(newArrivalsRes?.results || [])
        ]).filter((p: any) => {
          // Strictly admin items set via api.londonsimports.com (no vendor products)
          if (p.vendor && !p.is_staff && !p.vendor_is_staff) return false;
          const isPreorder = p.is_preorder || p.preorder_status === 'PREORDER';
          const isOutOfStock = p.status === 'OUT_OF_STOCK' || p.stock_quantity === 0;
          return !isPreorder && !isOutOfStock && p.preorder_status === 'READY_TO_SHIP';
        }),
        4,
        true // allowSesa: Sesa oil is an admin in-stock item for Instant Availability
      ),
      linkText: "Shop ready stock",
      linkHref: "/products?status=READY_TO_SHIP"
    }
  ];

  // 4. Horizontal Carousels: Curated Picks, Trending Now, New Arrivals
  const featured = getUniqueProducts(featuredRes?.results, 12);
  const trending = getUniqueProducts(trendingRes?.results, 12);
  const newArrivals = getUniqueProducts(newArrivalsRes?.results, 12);

  return (
    <div className="min-h-screen bg-surface dark:bg-slate-950 pb-20 transition-colors">

      {/* 1a. Mobile: tinted category bar + colour-shifting card carousel */}
      <MobileHomeHero cards={mobileHeroCards} />

      {/* 1b. Desktop hero (mobile uses the hero above) */}
      <div className="hidden md:block">
        <Suspense fallback={<HeroSkeleton />}>
          <HeroSection />
        </Suspense>
      </div>

      {/* 3. Category Feature Cards (Group 1 - Overlaps Hero Carousel on Desktop) */}
      <CategoryFeatureCards cards={group1Cards} overlap={true} />

      {/* Mobile: personalised picks, seasonal themes, shortcuts, product videos */}
      <RecommendedForYou fallback={recFallback} />
      <SeasonalFavourites title={seasonTitle()} themes={seasonThemes} />
      <ShopYourWay tiles={wayTiles} />
      <WatchAndShop products={videoProducts.slice(0, 8)} />
      <TrustStrip />

      {/* Mobile: endless "Discover" feed, then the closing sections */}
      <DiscoverFeed initial={discoverInitial} collages={discoverCollages} videos={videoProducts.slice(8)} />
      <KeepShopping />
      <PriceGrid title="Style steals under GH₵150" href="/products?category=womens-fashion&max_price=150" products={withImage(stealsRes?.results)} />
      <ExploreCategories tiles={exploreTiles} />
      <ColourBlock title="Appliances that do the work" href="/products?category=home-appliances" color="#C8102E" products={withImage(appliancesRes?.results)} />

      {/* Desktop sections (mobile has its own sections above) */}
      <div className="hidden md:block">

      {/* Editorial Notice: Local Market Cross-Link */}
      <div className="max-w-[1800px] mx-auto px-4 md:px-12 my-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 px-6 border border-border-standard rounded-2xl bg-surface-card transition-colors">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <p className="text-xs font-medium text-content-primary">
              Looking for items available in Ghana now? <span className="text-content-secondary">Shop ready-to-ship stock from verified local merchants with same-day dispatch.</span>
            </p>
          </div>
          <Link
            href={process.env.NODE_ENV === 'production' ? siteConfig.marketUrl : '/market'}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-content-primary hover:text-brand-emerald transition-colors shrink-0"
          >
            <span>Explore Local Market</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Active Seasonal / Curated Collections (Rendered only when active collections exist) */}
      {seasonalCollections && seasonalCollections.length > 0 && seasonalCollections.map((collection: any) => (
        <ProductCarouselShelf
          key={collection.id}
          title={collection.name}
          products={collection.products}
        />
      ))}

      {/* 4. Curated Picks Horizontal Carousel */}
      <ProductCarouselShelf title="Curated Picks" products={featured} />

      {/* 5. Category Feature Cards (Group 2) */}
      <CategoryFeatureCards cards={group2Cards} overlap={false} />

      {/* 6. Trending Now Horizontal Carousel */}
      <ProductCarouselShelf title="Trending Now" products={trending} />

      {/* 7. New Arrivals Horizontal Carousel */}
      <ProductCarouselShelf title="New Arrivals" products={newArrivals} />

      {/* 8. Trust Signals: Dynamic statistics, product reviews, and delivery photos */}
      <Suspense fallback={<div className="h-[400px] bg-surface animate-pulse" />}>
        <TrustSection />
      </Suspense>
      </div>

      {/* 9. Our Approach: Brand & Shipping Info (SEO Footer Position) */}
      <HomeSEOHeader />

      {/* 10. Deep Keyword SEO Accordion (Crawler Data Archive) */}
      <SEOAccordion />

      {/* Search Engine Optimization: Structured Data */}
      <FaqSchema />
    </div>
  );
}


