import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";
import withBundleAnalyzer from '@next/bundle-analyzer';
import withPWAInit from "@ducanh2912/next-pwa";

const DEFAULT_API_ROOT = 'https://api.londonsimports.com';
const apiRoot = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_ROOT;

let apiOrigin = DEFAULT_API_ROOT;
let apiHost = 'api.londonsimports.com';

try {
  const parsed = new URL(apiRoot);
  apiOrigin = parsed.origin;
  apiHost = parsed.hostname;
} catch (e) {
  console.error("Failed to parse NEXT_PUBLIC_API_URL:", e);
}

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  extendDefaultRuntimeCaching: true,
  fallbacks: {
    document: "/offline",
  },
    workboxOptions: {
      skipWaiting: true,
      clientsClaim: true,
      cleanupOutdatedCaches: true,
      importScripts: ['/push-worker.js'],
    runtimeCaching: [
      {
        // 1. Admin & Dashboard - NetworkOnly (Never cache or intercept admin portal)
        urlPattern: ({ url }) => 
          url.pathname.startsWith('/admin/') || 
          url.pathname.startsWith('/dashboard/admin/') ||
          url.pathname.startsWith('/api/assistant/'),
        handler: 'NetworkOnly',
      },
      {
        urlPattern: ({ url }) => 
          url.origin.includes('paystack.co') || 
          url.origin.includes('paystack.com') || 
          url.origin.includes('cloudflareinsights.com') ||
          url.origin.includes('google-analytics.com') ||
          url.origin.includes('googletagmanager.com') ||
          url.origin.includes('google.com') ||
          url.origin.includes('google.com.gh') ||
          url.origin.includes('gstatic.com') ||
          url.origin.includes('sentry.io') ||
          url.origin.includes('vercel.live'),
        handler: 'NetworkOnly',
      },
      {
        // 2. Public API GETs (Products, Blogs, Public Vendors) - SWR with Server Cache-Control Enforcement
        urlPattern: ({ url, request }) => {
          const isApiOrigin = url.origin === apiOrigin ||
            url.origin === 'https://api.londonsimports.com';
          if (!isApiOrigin || request.method !== 'GET') {
            return false;
          }

          // Aggressively normalize path BEFORE any matching:
          // 1. Collapse all runs of consecutive slashes (e.g. // → /)
          // 2. Ensure exactly one trailing slash
          const normalizedPath = url.pathname
            .replace(/\/{2,}/g, '/')          // collapse accidental duplicate slashes
            .replace(/\/+$/, '') + '/';        // strip trailing slashes, then add exactly one

          const segments = normalizedPath.split('/').filter(Boolean);
          if (segments[0] !== 'api' || segments[1] !== 'v1') return false;

          const resource = segments[2];
          const isPublicResource = ['products', 'blog', 'vendors'].includes(resource);
          if (!isPublicResource) return false;

          // List endpoints: /api/v1/products/, /api/v1/blog/, /api/v1/vendors/
          if (segments.length === 3) return true;

          // Detail endpoints: /api/v1/products/<slug>/, /api/v1/blog/<slug>/, /api/v1/vendors/<slug>/
          if (segments.length === 4) {
            const slug = segments[3];
            const isPrivateSlug = ['admin', 'preview', 'dashboard', 'profile', 'payouts'].includes(slug);
            return !isPrivateSlug;
          }

          const allowedDeepPaths = [
            '/api/v1/products/categories/',
            '/api/v1/products/banners/',
            '/api/v1/products/trending/'
          ];
          return allowedDeepPaths.includes(normalizedPath);
        },
        handler: 'StaleWhileRevalidate',
        options: {
          cacheName: 'api-data-swr',
          expiration: {
            maxEntries: 100,
            maxAgeSeconds: 15 * 60,
          },
          cacheableResponse: {
            statuses: [200],
          },
        },
      },
      {
        // 3. API - Other methods (Auth, Orders POST) - NetworkOnly
        urlPattern: ({ url }) => url.origin === apiOrigin && url.pathname.startsWith('/api/v1/'),
        handler: 'NetworkOnly',
      },
      {
        // 4. HTML documents (initial page loads) - NetworkFirst with short fallback
        urlPattern: ({ request }) => request.mode === 'navigate',
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages-cache',
          networkTimeoutSeconds: 5,
          expiration: {
            maxEntries: 15,
            maxAgeSeconds: 60 * 60, // 1 hour
          },
        },
      },
      {
        // 5. RSC Payloads & Data - NetworkFirst with shorter expiration
        urlPattern: ({ url }) => url.searchParams.has('_rsc') || url.pathname.includes('/_next/data/'),
        handler: 'NetworkFirst',
        options: {
          cacheName: 'next-data',
          expiration: {
            maxEntries: 100,
            maxAgeSeconds: 1 * 60 * 60, // 1 hour
          },
        },
      },
      {
        // 6. Static Assets - SWR
        urlPattern: ({ url }) => url.pathname.includes('/_next/static/') || url.pathname.includes('/_next/image'),
        handler: 'StaleWhileRevalidate',
        options: {
          cacheName: 'static-assets',
        },
      },
      {
        // 7. External Images (Cloudinary, Wikipedia, etc.) - CacheFirst for instant refresh loads
        urlPattern: ({ url }) =>
          url.origin === 'https://res.cloudinary.com' ||
          url.origin.includes('wikimedia.org') ||
          (url.origin === apiOrigin && url.pathname.startsWith('/media/')),
        handler: 'CacheFirst',
        options: {
          cacheName: 'image-cache',
          expiration: {
            maxEntries: 200,
            maxAgeSeconds: 30 * 24 * 60 * 60,
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
    ],
  },
});

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

const isDev = process.env.NODE_ENV === "development";

const CSP = [
  "default-src 'none'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval'" : ""} https://js.paystack.co https://static.cloudflareinsights.com https://browser.sentry-cdn.com https://*.sentry.io https://www.googletagmanager.com https://*.googletagmanager.com https://vercel.live https://*.google.com https://*.google.com.gh https://*.gstatic.com https://accounts.google.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://paystack.com https://accounts.google.com",
  `img-src 'self' data: https: blob: https://res.cloudinary.com https://*.cloudinary.com https://api.londonsimports.com https://*.londonsimports.com ${apiOrigin} https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://upload.wikimedia.org https://*.google.com https://*.google.com.gh https://*.gstatic.com ${isDev ? 'http://127.0.0.1:8000 http://localhost:8000' : ''}`,
  "font-src 'self' https://fonts.gstatic.com data:",
  `connect-src 'self' https://res.cloudinary.com https://api.cloudinary.com https://*.cloudinary.com https://api.londonsimports.com https://*.londonsimports.com ${apiOrigin} ${isDev ? 'http://127.0.0.1:8000 http://localhost:8000' : ''} https://api.paystack.co https://js.paystack.co https://checkout.paystack.com https://paystack.com https://payproxyapi.hubtel.com https://api-txnstatus.hubtel.com https://pay.hubtel.com https://*.hubtel.com https://*.sentry.io https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.googletagmanager.com https://stats.g.doubleclick.net https://*.google.com.gh https://*.google.com https://*.gstatic.com https://accounts.google.com https://identitytoolkit.googleapis.com https://oauth2.googleapis.com https://*.googleapis.com https://www.googleapis.com https://vercel.live https://*.wikimedia.org`,
  "frame-src 'self' https://js.paystack.co https://checkout.paystack.com https://vercel.live https://accounts.google.com https://*.google.com https://*.google.com.gh https://www.google.com https://maps.google.com https://www.youtube.com https://youtube.com https://pay.hubtel.com https://*.hubtel.com",
  "worker-src 'self' blob:",
  "child-src 'self' blob: https://*.google.com https://*.google.com.gh https://www.google.com https://maps.google.com https://www.youtube.com https://youtube.com https://pay.hubtel.com https://*.hubtel.com",
  "manifest-src 'self'",
  "media-src 'self' https://res.cloudinary.com https://*.cloudinary.com blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  isDev ? "" : "upgrade-insecure-requests"
].filter(Boolean).join('; ');

const nextConfig: NextConfig = {
  images: {
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [64, 128, 256, 384],
    loader: 'custom',
    loaderFile: './src/lib/imageLoader.ts',
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'api.londonsimports.com',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: apiHost,
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    // Tree-shake unused exports from these packages
    optimizePackageImports: [
      'lucide-react',
      '@tanstack/react-query'
    ],
  },
  // Modularize icon imports for smaller bundles
  modularizeImports: {
    'lucide-react': {
      transform: 'lucide-react/dist/esm/icons/{{kebabCase member}}',
      preventFullImport: true, // Error if someone imports the whole package
    },
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.plugins.push({
        apply(compiler: any) {
          compiler.hooks.thisCompilation?.tap('LegacyCssPlugin', (compilation: any) => {
            compilation.hooks.processAssets?.tap(
              {
                name: 'LegacyCssPlugin',
                stage: compiler.webpack?.Compilation?.PROCESS_ASSETS_STAGE_ADDITIONS || 500,
              },
              (assets: any) => {
                try {
                  const cssAssetKeys = Object.keys(assets).filter((k: string) => k.startsWith('static/css/') && k.endsWith('.css'));
                  let mainCssKey: string | null = null;
                  let maxSize = 0;
                  for (const key of cssAssetKeys) {
                    const size = assets[key]?.size?.() || 0;
                    if (size > maxSize) {
                      maxSize = size;
                      mainCssKey = key;
                    }
                  }
                  if (mainCssKey) {
                    const mainAsset = assets[mainCssKey];
                    const legacyHashes = [
                      'static/css/22d843d29efef3ed.css',
                      'static/css/8ef137cc7b45679b.css',
                      'static/css/2702258296b3bdef.css',
                      'static/css/0b77e07caaecc1ad.css',
                    ];
                    for (const legacy of legacyHashes) {
                      if (!assets[legacy]) {
                        assets[legacy] = mainAsset;
                      }
                    }
                  }
                } catch (e) {
                  console.warn('[LegacyCssPlugin] Warning:', e);
                }
              }
            );
          });
        }
      });
    }
    return config;
  },
  async headers() {
    return [
      {
        // Digital Asset Links — required for Android TWA full-screen mode
        source: '/.well-known/:path*',
        headers: [
          { key: 'Content-Type', value: 'application/json' },
          { key: 'Cache-Control', value: 'public, max-age=86400' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
      {
        // Android APK direct download
        source: '/londons-imports.apk',
        headers: [
          { key: 'Content-Type', value: 'application/vnd.android.package-archive' },
          { key: 'Content-Disposition', value: 'attachment; filename="londons-imports.apk"' },
          { key: 'Cache-Control', value: 'public, max-age=3600' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'Link',
            value: `<${apiOrigin}>; rel=preconnect, <https://api.londonsimports.com>; rel=preconnect`
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Content-Security-Policy',
            value: CSP
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups'
          },
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'same-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=(self), browsing-topics=()'
          }
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable'
          },
          {
            key: 'CDN-Cache-Control',
            value: 'public, max-age=31536000, immutable'
          },
          {
            key: 'Cloudflare-CDN-Cache-Control',
            value: 'public, max-age=31536000, immutable'
          }
        ],
      },
      {
        source: '/legacy-css/:path*',
        headers: [
          {
            key: 'Content-Type',
            value: 'text/css; charset=utf-8'
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable'
          }
        ],
      },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          // market subdomain -> /market (replaces the old middleware)
          source: '/',
          has: [{ type: 'host', value: 'market.londonsimports.com' }],
          destination: '/market',
        },
        {
          source: '/_next/static/css/22d843d29efef3ed.css',
          destination: '/legacy-css/22d843d29efef3ed.css',
        },
        {
          source: '/_next/static/css/8ef137cc7b45679b.css',
          destination: '/legacy-css/8ef137cc7b45679b.css',
        },
        {
          source: '/_next/static/css/2702258296b3bdef.css',
          destination: '/legacy-css/2702258296b3bdef.css',
        },
        {
          source: '/_next/static/css/0b77e07caaecc1ad.css',
          destination: '/legacy-css/0b77e07caaecc1ad.css',
        },
      ],
      afterFiles: [
        {
          source: '/api/feed/google/:path*',
          destination: `${DEFAULT_API_ROOT}/api/feed/google/:path*`,
        },
      ],
      fallback: [],
    };
  },
  async redirects() {
    return [
      {
        source: '/checker/agent',
        destination: '/checker/agent/about',
        permanent: true,
      },
      {
        source: '/products',
        has: [
          {
            type: 'query',
            key: 'category',
            value: '(?<slug>.*)',
          },
        ],
        destination: '/products/category/:slug',
        permanent: true,
      },
      {
        source: '/signup',
        destination: '/register',
        permanent: true,
      },
      {
        source: '/sourcing',
        destination: '/how-it-works',
        permanent: true,
      },
    ];
  },
};

export default withSentryConfig(
  withPWA(bundleAnalyzer(nextConfig)),
  {
    // For all available options, see:
    // https://github.com/getsentry/sentry-webpack-plugin#options

    // Suppresses source map uploading logs during build
    silent: true,
    org: "londons-imports",
    project: "javascript-nextjs",

    // For all available options, see:
    // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

    // Avoid uploading wide client bundles to keep bundle lean
    widenClientFileUpload: false,

    // Delete source maps after upload to Sentry to prevent bloating Vercel Deployment and Functions Storage
    sourcemaps: {
      deleteSourcemapsAfterUpload: true,
    },

    // Transpiles SDK to be compatible with IE11 (increases bundle size)
    // transpileClientSDK: true,
  }
);

