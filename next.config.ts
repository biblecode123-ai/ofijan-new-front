import type { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";
import { HTML_LIMITED_BOTS } from "./src/shared/lib/htmlLimitedBots";

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  // Local dev can be reached through the machine's network IP (for example
  // http://169.254.28.219:3000). Allow those hosts so Turbopack/HMR doesn't
  // trip over cross-origin dev restrictions.
  allowedDevOrigins: ["localhost", "127.0.0.1", "169.254.28.219"],
  // Hide the X-Powered-By: Next.js header (fingerprinting reduction).
  poweredByHeader: false,
  // Crawlers, AI crawlers included, get the title, description and canonical
  // in <head> on pages rendered per request (see htmlLimitedBots.ts).
  htmlLimitedBots: HTML_LIMITED_BOTS,
  // Permanent redirects: the plural category routes duplicate the canonical
  // singular pages (same component, same content) — consolidate for SEO and
  // fix the stale top-level links from the home/landing pages while at it.
  redirects: async () => [
    // Other hostnames serving this same app (Search Console shows ~70 pages
    // indexed on mail.ofijan.com): send them to the main site, path kept.
    ...["mail.ofijan.com", "www.ofijan.com"].map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: "https://ofijan.com/:path*",
      permanent: true,
    })),
    { source: "/exams/exit-exams", destination: "/exams/exit-exam", permanent: true },
    { source: "/exams/job-exams", destination: "/exams/job-exam", permanent: true },
    { source: "/exit-exams", destination: "/exams/exit-exam", permanent: true },
    { source: "/job-exams", destination: "/exams/job-exam", permanent: true },

    // SEO Preservation - Static Pages
    { source: "/about-us", destination: "/about", permanent: true },
    { source: "/termsofservice", destination: "/terms", permanent: true },
    { source: "/terms-of-service", destination: "/terms", permanent: true },
    { source: "/home", destination: "/", permanent: true },

    // SEO Preservation - Exam Categories
    { source: "/CoC", destination: "/exams", permanent: true },
    { source: "/Grade12", destination: "/exams/grade-12", permanent: true },
    { source: "/Grade8", destination: "/exams", permanent: true },
    { source: "/Grade6", destination: "/exams", permanent: true },
    { source: "/ngat", destination: "/exams/gat", permanent: true },
    { source: "/ExitExam", destination: "/exams/exit-exam", permanent: true },
    { source: "/Exit_Exam", destination: "/exams/exit-exam", permanent: true },
    { source: "/2015_exit_pdfs", destination: "/exams/exit-exam", permanent: true },
    { source: "/model-exam", destination: "/exams/exit-exam", permanent: true },
    { source: "/2015MosheExitExam", destination: "/exams/exit-exam", permanent: true },
    { source: "/easyexam", destination: "/exams", permanent: true },
    { source: "/ofijan_model_exams", destination: "/exams/exit-exam", permanent: true },

    // SEO Preservation - Dashboard
    { source: "/dashboard", destination: "/student/dashboard", permanent: true },
    // Intentionally omitted: "/Login" -> "/login" caused a self-redirect loop
    // because redirects are effectively case-insensitive for the same route.
    { source: "/signup", destination: "/register", permanent: true },
    { source: "/forgotpassword", destination: "/forgot-password", permanent: true },

    // SEO Preservation - Dynamic Routes
    { source: "/exit/:id", destination: "/exam/:id", permanent: true },
    { source: "/exam/details/:id", destination: "/exam/:id", permanent: true },
    // Legacy /ofijan_exam_plate URLs are resolved by the route handler, which
    // verifies that the exam still exists before redirecting to /exam/{id}.
    // More old-site URLs Search Console still shows (they returned 404).
    { source: "/ofijan_question_plate/:id", destination: "/exams", permanent: true },
    { source: "/quizzes", destination: "/quiz-hub", permanent: true },
    { source: "/exit-", destination: "/exams/exit-exam", permanent: true },
    // Legacy /exit-exam URLs are resolved by src/app/exit-exam/[...legacy]/page.tsx.
    // That route looks up the department in the live directory before redirecting,
    // avoiding broken redirects for stale aliases and old mock-exam names.
    { source: "/exit-exam", destination: "/exams/exit-exam", permanent: true },
    { source: "/exams/ngat", destination: "/exams/gat", permanent: true },
    // Renamed department slug: "Agribussiness ..." -> "Agribusiness ..." (run
    // seo:fix-content-names on the backend first, then deploy this redirect).
    {
      source: "/exams/exit-exam/agribussiness-and-value-chain-management/:path*",
      destination: "/exams/exit-exam/agribusiness-and-value-chain-management/:path*",
      permanent: true,
    },
    // Duplicate department merged into the plural "resources" department
    // (backend: seo:merge-water-resources-department). Keep the plural URL.
    {
      source: "/exams/exit-exam/water-resource-and-irrigation-engineering/:path*",
      destination: "/exams/exit-exam/water-resources-and-irrigation-engineering/:path*",
      permanent: true,
    },
    // NGAT/GAT has one public page; its numeric department copies redirect there.
    { source: "/exams/department/57", destination: "/exams/gat", permanent: true },
    { source: "/exams/department/889", destination: "/exams/gat", permanent: true },

    // Categories no longer offered to students, and legacy dashboard URLs.
    // These used to call redirect() inside the page, which runs after the
    // response has started streaming, so crawlers got a 200 page with the
    // home title instead of a real redirect.
    { source: "/exams/coc", destination: "/exams", permanent: true },
    { source: "/exams/grade-6", destination: "/exams", permanent: true },
    { source: "/exams/grade-8", destination: "/exams", permanent: true },
    { source: "/student", destination: "/", permanent: false },
    { source: "/student/dashboard", destination: "/", permanent: false },
  ],
  rewrites: async () => [
    { source: '/manifest.json', destination: '/manifest.webmanifest' },
    // Browsers and crawlers ask for /favicon.ico directly; it used to 404.
    { source: '/favicon.ico', destination: '/images/olml.png' },
  ],
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Content-Security-Policy",
          value: process.env.NODE_ENV === 'production'
            ? "default-src 'self'; script-src 'self' 'unsafe-inline' https://telegram.org https://static.cloudflareinsights.com https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://google.com https://*.google.com https://*.googleadservices.com https://*.googletagservices.com https://*.gstatic.com https://ep2.adtrafficquality.google; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob: https://*.google-analytics.com https://*.googletagmanager.com https://pagead2.googlesyndication.com https://*.doubleclick.net; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https: https://cloudflareinsights.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://ep2.adtrafficquality.google; media-src 'self' https: blob: data:; frame-src 'self' https: blob: https://*.google.com https://*.doubleclick.net; frame-ancestors 'none';"
            // Dev only: allow a local (http) Laravel API on 127.0.0.1/localhost.
            : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://telegram.org https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://google.com https://*.google.com https://*.googleadservices.com https://*.googletagservices.com https://*.gstatic.com https://ep2.adtrafficquality.google; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob: http://127.0.0.1:* http://localhost:* https://*.google-analytics.com https://*.googletagmanager.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https: http://127.0.0.1:* http://localhost:* https://ep2.adtrafficquality.google; media-src 'self' https: blob: data: http://127.0.0.1:* http://localhost:*; frame-src 'self' https: blob: http://127.0.0.1:* http://localhost:*; frame-ancestors 'none';",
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
    // Signed-in, per-student and admin pages must not appear in search.
    // /student/universities is a public directory and stays indexable.
    ...[
      "/student/:path((?!universities).*)",
      "/admin/:path*",
      "/attempts/:path*",
      "/practice/:path*",
      "/exam/:id/select-mode",
      "/exam/:id/results",
      "/quizzes/:id/attempt",
      "/quizzes/:id/result",
      "/onboarding/:path*",
      "/auth/:path*",
      "/login",
      "/register",
      "/forgot-password",
      "/short-notes",
      "/verify-email",
      "/reset-password",
    ].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
    })),
  ],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "2019api.ofijan.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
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