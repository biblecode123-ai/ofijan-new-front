import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import SiteShell from "@shared/components/SiteShell";
import { BACKEND_URL, googleAnalyticsId, adsenseClientId } from "@shared/lib/config";
import AnalyticsPageViewTracker from "@shared/components/AnalyticsPageViewTracker";
import JsonLd from "@/components/SEO/JsonLd";
import { DEFAULT_OG_IMAGE, SITE_URL, SOCIAL_PROFILES } from "@shared/lib/seo";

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

const siteUrl = SITE_URL;
const SITE_DESCRIPTION =
  "Practise the Ethiopian university exit exam by department and the NGAT (Graduate Admission Test, also called GAT) with past and model questions, answers, explanations and timed mock tests.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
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
    title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
    description: SITE_DESCRIPTION,
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: "Ofijan Exams – Your Exam Companion" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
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
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
  other: {
    "llms-txt": `${siteUrl}/llms.txt`,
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
        "@type": "EducationalOrganization",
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
        {adsenseClientId ? (
          // Plain <script>, not next/script: next/script stamps a
          // `data-nscript` attribute on the tag, and AdSense logs
          // "AdSense head tag doesn't support data-nscript attribute".
          // This is the snippet Google documents, which React 19 hoists
          // into <head> once and loads async.
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
            crossOrigin="anonymous"
          />
        ) : null}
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
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
