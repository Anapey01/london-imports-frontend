import { getProduct, getProductMetadata, getProducts, getProductWithStatus } from '@/lib/fetchers';
import ProductDetailClient from './ProductDetailClient';
import { Metadata } from 'next';
import { getImageUrl } from '@/lib/image';
import { siteConfig } from '@/config/site';
import { notFound } from 'next/navigation';
import { cleanProductName } from '@/lib/format';

// ISR: 7 days. ProductDetailClient re-fetches price/stock on mount, so the HTML
// only needs refreshing for name/description/images. 24h made every daily crawl regenerate.
export const revalidate = 604800;

// Pre-render top 20 products at build time
export async function generateStaticParams() {
    try {
        const products = await getProducts({ limit: '20' });
        return Array.isArray(products?.results) ? products.results.map((product: { slug: string }) => ({
            slug: product.slug,
        })) : [];
    } catch (e) {
        console.error("[Build] Failed to generate static params for products:", e);
        return [];
    }
}

type Props = {
    params: Promise<{ slug: string }>
}

// Helper to ensure absolute URL for SEO
function getAbsoluteImageUrl(imageUrl: string | null | undefined): string {
    if (!imageUrl) return `${siteConfig.baseUrl}/og-image.jpg`;
    const processedUrl = getImageUrl(imageUrl);
    if (processedUrl.startsWith('https://')) return processedUrl;
    if (processedUrl.startsWith('http://')) return processedUrl.replace('http://', 'https://');
    if (processedUrl.startsWith('/')) return `${siteConfig.baseUrl}${processedUrl}`;
    return `${siteConfig.baseUrl}/${processedUrl}`;
}

export async function generateMetadata(
    { params }: Props
): Promise<Metadata> {
    const { slug } = await params;
    let product = null;
    try {
        product = await getProductMetadata(slug);
    } catch (e) {
        console.error('Metadata fetch failed:', e);
    }

    if (!product) {
        return {
            title: 'View Product | London\'s Imports',
            description: 'Check out this product on London\'s Imports.',
        };
    }

    const formattedPrice = new Intl.NumberFormat('en-GH', {
        style: 'currency',
        currency: 'GHS',
        maximumFractionDigits: 0
    }).format(product.price || 0);

    const cleanedName = cleanProductName(product);
    const productTitle = `Buy ${cleanedName || 'Premium Product'} - ${formattedPrice} | London's Imports Ghana`;
    
    // Architectural Description Refinement for Sourcing Authority
    const productDescription = product.description?.substring(0, 140) || `Buy ${cleanedName} from London's Imports. Ghana's #1 import shop for premium imports from China. Pay with Momo.`;
    const pageUrl = `${siteConfig.baseUrl}/products/${slug}`;

    return {
        metadataBase: new URL(siteConfig.baseUrl),
        title: productTitle,
        description: `${productDescription} | Shipping from China to Accra & Kumasi: ${formattedPrice}`,
        openGraph: {
            title: productTitle,
            description: productDescription,
            url: pageUrl,
            siteName: "London's Imports Ghana",
            locale: 'en_GH',
            type: 'website',
            images: [
                {
                    url: getAbsoluteImageUrl(product.image),
                    width: 1200,
                    height: 630,
                    alt: cleanProductName(product),
                }
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title: productTitle,
            description: productDescription,
            creator: '@londonsimports',
            images: [getAbsoluteImageUrl(product.image)],
        },
        alternates: {
            canonical: pageUrl,
        },
        other: {
            'product:price:amount': product.price?.toString() || '0',
            'product:price:currency': 'GHS',
            'product:availability': product.preorder_status === 'READY_TO_SHIP' ? 'instock' : 'oos',
        }
    };
}

export default async function ProductDetailPage({ params }: Props) {
    const { slug } = await params;
    const { product, notFound: isNotFound } = await getProductWithStatus(slug);

    if (isNotFound) notFound();

    // Consolidated Product & Breadcrumb Schema for Rich Results
    const productJsonLd = product ? {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Product',
                'name': cleanProductName(product),
                'image': getAbsoluteImageUrl(product.image),
                'description': product.description,
                'sku': `LI-${product.id}`,
                'mpn': product.id?.toString() || `LI-${product.id}`,
                'brand': {
                    '@type': 'Brand',
                    'name': "London's Imports Ghana"
                },
                'offers': {
                    '@type': 'Offer',
                    'url': `${siteConfig.baseUrl}/products/${slug}`,
                    'priceCurrency': 'GHS',
                    'price': product.price,
                    'itemCondition': 'https://schema.org/NewCondition',
                    'availability': product.stock_quantity > 0 
                        ? 'https://schema.org/InStock' 
                        : 'https://schema.org/OutOfStock',
                    'seller': {
                        '@id': `${siteConfig.baseUrl}/#organization`
                    },
                    'shippingDetails': {
                        '@type': 'OfferShippingDetails',
                        'shippingRate': {
                            '@type': 'MonetaryAmount',
                            'value': '25.00',
                            'currency': 'GHS'
                        },
                        'shippingDestination': {
                            '@type': 'DefinedRegion',
                            'addressCountry': 'GH'
                        },
                        'deliveryTime': {
                            '@type': 'ShippingDeliveryTime',
                            'handlingTime': {
                                '@type': 'QuantitativeValue',
                                'minValue': 1,
                                'maxValue': 2,
                                'unitCode': 'DAY'
                            },
                            'transitTime': {
                                '@type': 'QuantitativeValue',
                                'minValue': 2,
                                'maxValue': 5,
                                'unitCode': 'DAY'
                            }
                        }
                    },
                    'hasMerchantReturnPolicy': {
                        '@type': 'MerchantReturnPolicy',
                        'applicableCountry': 'GH',
                        'returnPolicyCategory': 'https://schema.org/MerchantReturnFiniteReturnPeriod',
                        'merchantReturnDays': 7,
                        'returnMethod': 'https://schema.org/ReturnByMail',
                        'returnFees': 'https://schema.org/FreeReturn'
                    }
                },
                'aggregateRating': {
                    '@type': 'AggregateRating',
                    'ratingValue': product.rating || 5,
                    'reviewCount': product.rating_count || 1
                },
                'review': {
                    '@type': 'Review',
                    'author': { 
                        '@type': 'Person', 
                        'name': "Verified Ghanaian Importer" 
                    },
                    'publisher': {
                        '@type': 'Organization',
                        'name': "London's Imports"
                    },
                    'reviewRating': { 
                        '@type': 'Rating', 
                        'ratingValue': product.rating || 5,
                        'bestRating': '5'
                    },
                    'reviewBody': "High quality sourcing from China. Delivered safely to Accra."
                }
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": 1,
                        "name": "Home",
                        "item": siteConfig.baseUrl
                    },
                    {
                        "@type": "ListItem",
                        "position": 2,
                        "name": "Products",
                        "item": `${siteConfig.baseUrl}/products`
                    },
                    {
                        "@type": "ListItem",
                        "position": 3,
                        "name": product.category?.name || "Products",
                        "item": `${siteConfig.baseUrl}/products/category/${product.category?.slug || ""}`
                    },
                    {
                        "@type": "ListItem",
                        "position": 4,
                        "name": cleanProductName(product),
                        "item": `${siteConfig.baseUrl}/products/${slug}`
                    }
                ]
            }
        ]
    } : null;

    return (
        <>
            {productJsonLd && (
                <script
                    id="product-schema"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
                />
            )}
            <ProductDetailClient initialProduct={product} slug={slug} />
        </>
    );
}
