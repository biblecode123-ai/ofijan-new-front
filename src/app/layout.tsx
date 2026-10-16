import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import SiteShell from "@shared/components/SiteShell";
import { API_ORIGIN, googleAnalyticsId, adsenseClientId } from "@shared/lib/config";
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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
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
  googleAdSense: {
    publisherId: adsenseClientId,
  },
  openGraph: {
    type: "website",
    title: "Ofijan — Ethiopia's Ultimate Online Exam Platform",
    description:
      "Prepare for Ethiopia's national exit exams, GAT, COC, job exams and more with Ofijan's expertly curated question bank, study plans and mock exams.",
    siteName: "Ofijan",
    ...(siteUrl ? { url: siteUrl } : {}),
    images: siteUrl ? [{ url: "/images/olml.png", width: 1200, height: 630, alt: "Ofijan Logo" }] : undefined,
  },
  twitter: {
    card: "summary_large_image",
    title: "Ofijan — Ethiopia's Ultimate Online Exam Platform",
    description:
      "Prepare for Ethiopia's national exit exams, GAT, COC, job exams and more with Ofijan's expertly curated question bank, study plans and mock exams.",
    ...(siteUrl ? { images: ["/images/olml.png"] } : {}),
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
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="dns-prefetch" href={BACKEND_URL} />
        <link rel="preconnect" href={BACKEND_URL} crossOrigin="anonymous" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Ofijan",
            url: siteUrl || "https://ofijan.com",
            description:
              "Ethiopia's ultimate online exam platform — practice exit exams, GAT, COC, job exams and more with curated question banks and mock tests.",
            potentialAction: {
              "@type": "SearchAction",
              target: `${siteUrl || "https://ofijan.com"}/exams?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "EducationalOrganization",
            name: "Ofijan",
            url: siteUrl || "https://ofijan.com",
            description: "Providing quality educational resources for Ethiopian university students",
            logo: `${siteUrl || "https://ofijan.com"}/images/olml.png`,
            sameAs: [
              "https://www.facebook.com/ofijanedu",
              "https://twitter.com/ofijanedu",
              "https://www.linkedin.com/company/ofijan"
            ]
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: siteUrl || "https://ofijan.com"
              }
            ]
          }),
        }}
      />
      </head>
      <body
        className={`${displayFont.variable} ${hankenGrotesk.variable} antialiased flex flex-col min-h-screen`}
        suppressHydrationWarning
      >
        {googleAnalyticsId ? (
          <>
            <Script id="google-analytics-init" strategy="beforeInteractive">
              {`window.dataLayer = window.dataLayer || []; window.gtag = function(){window.dataLayer.push(arguments);}; window.gtag('js', new Date()); window.gtag('config', '${googleAnalyticsId}', { send_page_view: false });`}
            </Script>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Suspense fallback={null}>
              <AnalyticsPageViewTracker />
            </Suspense>
          </>
        ) : null}
        {adsenseClientId ? (
          <Script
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
