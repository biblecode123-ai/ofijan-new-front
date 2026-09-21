import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import SiteShell from "@shared/components/SiteShell";
import { BACKEND_URL } from "@shared/lib/config";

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

// Backend origin for DNS-prefetch / preconnect hints — derived from the
// centralized config so the hint stays correct if the API host moves.
// Parsed defensively: a malformed env value must never crash the root layout.
let API_ORIGIN = "https://2019api.ofijan.com";
try {
  API_ORIGIN = new URL(BACKEND_URL).origin;
} catch {
  /* keep the default origin */
}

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
  ],
  authors: [{ name: "Ofijan" }],
  openGraph: {
    type: "website",
    title: "Ofijan — Ethiopia's Ultimate Online Exam Platform",
    description:
      "Prepare for Ethiopia's national exit exams, GAT, COC, job exams and more with Ofijan's expertly curated question bank, study plans and mock exams.",
    siteName: "Ofijan",
    ...(siteUrl ? { url: siteUrl } : {}),
    images: siteUrl ? [{ url: "/images/olml.png", width: 512, height: 512 }] : undefined,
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
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: {
    icon: "/images/olml.png",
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
        <link rel="dns-prefetch" href={API_ORIGIN} />
        <link rel="preconnect" href={API_ORIGIN} crossOrigin="anonymous" />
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
      </head>
      <body
        className={`${displayFont.variable} ${hankenGrotesk.variable} antialiased flex flex-col min-h-screen`}
        suppressHydrationWarning
      >
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}