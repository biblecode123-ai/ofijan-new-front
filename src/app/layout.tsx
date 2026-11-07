import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import SiteShell from "@shared/components/SiteShell";
import { BACKEND_URL, googleAnalyticsId, adsenseClientId } from "@shared/lib/config";
import AnalyticsPageViewTracker from "@shared/components/AnalyticsPageViewTracker";

// Display face carries the scholastic personality (headings only);
// Hanken Grotesk is the quiet, highly legible body/UI sans.
const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ofijan.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Ofijan — Ethiopia's Ultimate Online Exam Platform",
    template: "%s | Ofijan",
  },
  description:
    "Prepare for Ethiopia's national exit exams, GAT, COC, job exams and more with Ofijan's expertly curated question bank, study plans and mock exams.",
  keywords: [
    "exit exam Ethiopia",
    "GAT exam prep",
    "COC exam",
    "grade 12 exam Ethiopia",
    "online exam platform",
    "Ofijan",
    "university exit exam",
    "model exit exams",
    "exam blueprints",
    "Ethiopian education",
    "exit exam answers",
    "national exit exam",
    "exam preparation Ethiopia",
  ],
  authors: [{ name: "Ofijan" }],
  creator: "Ofijan",
  publisher: "Ofijan",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Ofijan — Ethiopia's Ultimate Online Exam Platform",
    description:
      "Prepare for Ethiopia's national exit exams, GAT, COC, job exams and more with Ofijan's expertly curated question bank, study plans and mock exams.",
    siteName: "Ofijan",
    url: siteUrl,
    images: [{ url: `${siteUrl}/images/olml.png`, width: 1200, height: 630, alt: "Ofijan Logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ofijan — Ethiopia's Ultimate Online Exam Platform",
    description:
      "Prepare for Ethiopia's national exit exams, GAT, COC, job exams and more with Ofijan's expertly curated question bank, study plans and mock exams.",
    images: [`${siteUrl}/images/olml.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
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
  alternates: {
    canonical: siteUrl,
    languages: {
      'en': siteUrl,
      'en-ET': siteUrl,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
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
        description:
          "Ethiopia's ultimate online exam platform — practice exit exams, GAT, COC, job exams and more with curated question banks and mock tests.",
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/exams?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
        inLanguage: "en-ET",
      },
      {
        "@type": "EducationalOrganization",
        "@id": `${siteUrl}/#organization`,
        name: "Ofijan",
        url: siteUrl,
        logo: `${siteUrl}/images/olml.png`,
        sameAs: [
          "https://www.tiktok.com/@ofijan.com",
          "https://t.me/ofijan_exams",
        ],
        contactPoint: {
          "@type": "ContactPoint",
          email: "support@ofijan.com",
          contactType: "customer support",
        },
        address: {
          "@type": "PostalAddress",
          addressCountry: "ET",
        },
      },
    ],
  };

  return (
    <html lang="en-ET" suppressHydrationWarning>
      <head>
        <link rel="dns-prefetch" href={BACKEND_URL} />
        <link rel="preconnect" href={BACKEND_URL} crossOrigin="anonymous" />
        {/* Preload first banner image for LCP */}
        <link rel="preload" href="/banner/ofijan%201.webp" as="image" fetchPriority="high" />
        <Script
          id="structured-data"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />
        {/* GEO meta tags for Ethiopia targeting */}
        <meta name="geo.region" content="ET" />
        <meta name="geo.placename" content="Ethiopia" />
        <meta name="geo.position" content="9.1450;40.4897" />
        <meta name="ICBM" content="9.1450, 40.4897" />
      </head>
      <body
        className={`${displayFont.variable} ${hankenGrotesk.variable} antialiased flex flex-col min-h-screen`}
        suppressHydrationWarning
      >
        {googleAnalyticsId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
              strategy="afterInteractive"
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
        {adsenseClientId ? (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
