import type { NextConfig } from "next";
import { legacyProductRedirects } from './src/lib/legacy-product-redirects';

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cpimg.tistatic.com',
      },
      {
        protocol: 'https',
        hostname: 'tiimg.tistatic.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  compress: true,
  async redirects() {
    return [
      ...Object.entries(legacyProductRedirects).map(([oldSlug, newSlug]) => ({
        source: `/products/${oldSlug}`,
        destination: `/products/${newSlug}`,
        statusCode: 301 as const,
      })),
      {
        source: '/categories/:slug',
        destination: '/products/category/:slug',
        statusCode: 301 as const,
      },
      {
        source: '/products',
        has: [{ type: 'query' as const, key: 'category', value: '(?<category>[a-z0-9-]+)' }],
        missing: [{ type: 'query' as const, key: 'search' }, { type: 'query' as const, key: 'page' }],
        destination: '/products/category/:category',
        statusCode: 301 as const,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
