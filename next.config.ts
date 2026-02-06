import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  
  // Strict compression for better performance and SEO (Core Web Vitals)
  compress: true,
  
  // Image optimization settings for better performance
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
    // Enable optimized images with modern formats (AVIF, WebP)
    formats: ['image/avif', 'image/webp'],
    // Optimize image loading for LCP (Largest Contentful Paint)
    minimumCacheTTL: 31536000,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Security headers for OAuth and external integrations + SEO headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Security headers
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          {
            key: "Cross-Origin-Embedder-Policy",
            value: "credentialless",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "cross-origin",
          },
          // SEO and Performance headers
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Enable prefetch for DNS lookups
          {
            key: "Link",
            value: "</fonts.googleapis.com>; rel=preconnect, </fonts.gstatic.com>; rel=preconnect",
          },
        ],
      },
      // Cache static assets aggressively
      {
        source: "/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Optimize fonts caching
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Cache images appropriately
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, must-revalidate",
          },
        ],
      },
    ];
  },

  // Rewrites for API routes optimization
  async rewrites() {
    return {
      beforeFiles: [
        // Add any necessary API route rewrites here
      ],
      afterFiles: [
        // Fallback rewrites
      ],
    };
  },

  // Redirects for SEO (e.g., old URLs to new ones)
  async redirects() {
    return [
      // Add redirects for old URLs if needed
      // Example:
      // {
      //   source: "/old-path/:path*",
      //   destination: "/new-path/:path*",
      //   permanent: true, // 301 redirect for SEO
      // },
    ];
  },

  // Experimental optimizations
  experimental: {
    // Enable edge runtime for API routes if needed
    esmExternals: true,
    // Enable React optimizations
    optimizePackageImports: ["lucide-react", "@mui/material"],
  },

  // Enable SWR and other cache optimizations
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 5,
  },

  // Performance hints
  productionBrowserSourceMaps: false,
};

export default nextConfig;
