import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import SiteShell from "@shared/components/SiteShell";
import { BACKEND_URL } from "@shared/lib/config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  // The font is applied to <body> via CSS variable with `display: swap`, so
  // the preload link is rarely consumed in time — Chrome logs a
  // "preloaded using link preload but not used" warning for it.
  preload: false,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

// Backend origin for DNS-prefetch / preconnect hints — derived from the
// centralized config so the hint stays correct if the API host moves.
// Parsed defensively: a malformed env value must never crash the root layout.
let API_ORIGIN = "https://ofijan.barakaagroplc.com";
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
      </head>
      <body
        className={`${geistSans.variable} antialiased flex flex-col min-h-screen`}
        suppressHydrationWarning
      >
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
