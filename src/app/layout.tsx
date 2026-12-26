import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Atkinson_Hyperlegible_Next, Lexend, Noto_Sans_Ethiopic } from "next/font/google";
import "./globals.css";
import SiteShell from "@shared/components/SiteShell";
import { BACKEND_URL, googleAnalyticsId, adsenseClientId } from "@shared/lib/config";
import AnalyticsPageViewTracker from "@shared/components/AnalyticsPageViewTracker";
import JsonLd from "@/components/SEO/JsonLd";
import { DEFAULT_OG_IMAGE, SITE_URL, SOCIAL_PROFILES } from "@shared/lib/seo";

/**
 * Site typography.
 *
 * Body and UI text: Atkinson Hyperlegible Next. It was designed for maximum
 * legibility, so letters and figures that look alike in most fonts
 * (I l 1, O 0, rn m) stay distinct. That matters on an exam site, where
 * students read questions, options and numbers on small phone screens.
 *
 * Headings: Lexend, a family drawn for reading ease, with clear, open shapes
 * that hold up at bold weights. Both are variable fonts, so one file each
 * covers every weight the site uses.
 */
const bodyFont = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const displayFont = Lexend({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const notoSansEthiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  variable: "--font-ethiopic",
  display: "swap",
  // Ethiopic glyphs are needed only on a subset of pages. Keep the font
  // available, but do not preload it on every English-first route.
  preload: false,
});

const siteUrl = SITE_URL;
const SITE_DESCRIPTION =
  "Prepare for Ethiopia's university Exit Exam and NGAT/GAT with department-based practice, model exams, explanations and timed study.";
const IS_PRODUCTION_BUILD = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Ethiopian Exit Exam & NGAT Practice | Ofijan",
    template: "%s | Ofijan",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Ofijan",
  authors: [{ name: "Ofijan" }],
  creator: "Ofijan",
  publisher: "Ofijan",
  openGraph: {
    type: "website",
    locale: "en_ET",
    siteName: "Ofijan",
    title: "Ethiopian Exit Exam & NGAT Practice | Ofijan",
    description: SITE_DESCRIPTION,
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: "Ofijan Exams – Your Exam Companion" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ethiopian Exit Exam & NGAT Practice | Ofijan",
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: IS_PRODUCTION_BUILD,
    follow: true,
    googleBot: {
      index: IS_PRODUCTION_BUILD,
      follow: true,
      "max-image-preview": "large",
      "max-video-preview": -1,
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/images/olml.png",
    apple: "/images/olml.png",
  },
  manifest: "/manifest.json",
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
  other: {
    "llms-txt": `${siteUrl}/llms.txt`,
    // Keeps the site verified with AdSense now that the ad script is only
    // loaded for visitors who see ads (see AdSenseLoader).
    ...(adsenseClientId ? { "google-adsense-account": adsenseClientId } : {}),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#594fb6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "Ofijan",
        description: SITE_DESCRIPTION,
        publisher: { "@id": `${siteUrl}/#organization` },
        inLanguage: "en-ET",
      },
      {
        "@type": ["Organization", "EducationalOrganization"],
        "@id": `${siteUrl}/#organization`,
        name: "Ofijan",
        alternateName: "Ofijan Exams",
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/images/olml.png`,
        },
        description:
          "Ofijan is an Ethiopian online exam preparation platform with past and model questions for the national university exit exam, by department, and the NGAT (National Graduate Admission Test, also called GAT).",
        areaServed: { "@type": "Country", name: "Ethiopia" },
        sameAs: SOCIAL_PROFILES,
        contactPoint: {
          "@type": "ContactPoint",
          email: "support@ofijan.com",
          contactType: "customer support",
          availableLanguage: ["English", "Amharic"],
        },
      },
    ],
  };

  return (
    <html lang="en-ET" suppressHydrationWarning>
      <head>
        <link rel="dns-prefetch" href={BACKEND_URL} />
        <link rel="preconnect" href={BACKEND_URL} crossOrigin="anonymous" />
        <JsonLd data={structuredData} />
      </head>
      <body
        className={`${bodyFont.variable} ${displayFont.variable} ${notoSansEthiopic.variable} antialiased flex flex-col min-h-screen`}
        suppressHydrationWarning
      >
        {googleAnalyticsId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
              strategy="lazyOnload"
            />
            <Script id="google-analytics-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;
                gtag('js', new Date());
                gtag('config', '${googleAnalyticsId}', {
                  send_page_view: false
                });
              `}
            </Script>
            <Suspense fallback={null}>
              <AnalyticsPageViewTracker />
            </Suspense>
          </>
        ) : null}
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
