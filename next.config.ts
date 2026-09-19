import type { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  // Hide the X-Powered-By: Next.js header (fingerprinting reduction).
  poweredByHeader: false,
  // Permanent redirects: the plural category routes duplicate the canonical
  // singular pages (same component, same content) — consolidate for SEO and
  // fix the stale top-level links from the home/landing pages while at it.
  redirects: async () => [
    { source: "/exams/exit-exams", destination: "/exams/exit-exam", permanent: true },
    { source: "/exams/job-exams", destination: "/exams/job-exam", permanent: true },
    { source: "/exit-exams", destination: "/exams/exit-exam", permanent: true },
    { source: "/job-exams", destination: "/exams/job-exam", permanent: true },
  ],
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Content-Security-Policy",
          value: process.env.NODE_ENV === 'production'
            ? "default-src 'self'; script-src 'self' 'unsafe-inline' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self' https:; frame-src 'self' https: blob:; frame-ancestors 'none';"
            // Dev only: allow a local (http) Laravel API on 127.0.0.1/localhost.
            : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self' https: http://127.0.0.1:* http://localhost:*; frame-src 'self' https: blob: http://127.0.0.1:* http://localhost:*; frame-ancestors 'none';",
        },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
        { key: "X-XSS-Protection", value: "1; mode=block" },
      ],
    },
  ],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "2019api.ofijan.com",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    // Disabled: critters inlines only partial CSS and defers the rest, which
    // reflowed the hero after first paint (measured CLS 1.0 — the worst
    // possible score). The two same-origin stylesheets are small and cheap;
    // render-blocking them is correct.
    optimizeCss: false,
    optimizePackageImports: [
      "lucide-react",
    ],
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },
  turbopack: {},
  webpack: (config) => ({
    ...config,
  }),
};

export default bundleAnalyzer(nextConfig);
