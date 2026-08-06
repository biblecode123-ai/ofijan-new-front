import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import SiteShell from "@shared/components/SiteShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  // The font is applied to <body> via CSS variable with `display: swap`, so
  // the preload link is rarely consumed in time — Chrome logs a
  // "preloaded using link preload but not used" warning for it.
  preload: false,
});

export const metadata: Metadata = {
  title: "Ofijan Exam Platform",
  description: "Ofijan exam learning platform",
  icons: {
    icon: "/images/olml.png",
  },
  ...(process.env.NEXT_PUBLIC_SITE_URL
    ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL) }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#594fb6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} antialiased flex flex-col min-h-screen`}
        suppressHydrationWarning
      >
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
