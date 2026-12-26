"use client";
import Link from "next/link";
import Image from "next/image";
import { Facebook, Youtube, Music, Send, Linkedin } from "lucide-react";
import { usePathname } from "next/navigation";
import { EXAM_CATEGORY_LIST, examCategoryHref, isStudentFacingCategory } from "@shared/lib/examCategories";

export default function Footer() {
  const pathname = usePathname();

  // The homepage uses the requested compact brand footer. Other pages retain
  // their existing footer and link groups.
  if (pathname === "/") {
    return (
      <footer className="print:hidden bg-gradient-to-r from-[#30256f] to-[#111b3d] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-9 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-xl">
            <p className="font-display text-2xl font-bold leading-snug sm:text-3xl">
              Learn, Study &amp; Test Your Limits with <span className="text-[#f5d65c]">Ofijan</span>
            </p>
            <p className="mt-4 text-xs font-medium tracking-wide text-white/70">
              © OFIN TECHNOLOGIES 2026
            </p>
          </div>
          <div className="flex flex-col gap-6 lg:items-end">
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-white/90">
              <Link href="/about" className="hover:text-[#f5d65c]">About Us</Link>
              <Link href="/terms" className="hover:text-[#f5d65c]">Terms of Service</Link>
              <Link href="/privacy" className="hover:text-[#f5d65c]">Privacy Policy</Link>
            </nav>
            <div aria-label="Ofijan social media" className="flex items-center gap-3">
              <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on Telegram" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]">
                <Send className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on YouTube" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]">
                <Youtube className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="https://www.linkedin.com/search/results/companies/?keywords=Ofijan" target="_blank" rel="noopener noreferrer" aria-label="Find Ofijan on LinkedIn" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]">
                <Linkedin className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="https://www.tiktok.com/@ofijan_exams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on TikTok" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]">
                <Music className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on Facebook" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]">
                <Facebook className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // Categories come from the shared examCategories module (single source of
  // truth for labels/slugs site-wide); hrefs handle the Quiz/Real Exam route
  // overrides via examCategoryHref.

  return (
    <footer className="border-t-4 border-gold bg-[#594fb6] text-white print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 py-14 lg:grid-cols-[1.1fr_2fr] lg:gap-16 lg:py-16">
          {/* Brand */}
          <div>
            <Link href="/" className="group inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                <Image
                  src="/images/olml.png"
                  alt="Ofijan Logo"
                  width={40}
                  height={40}
                  priority
                  className="h-9 w-9 object-contain brightness-0 invert"
                />
              </span>
              <span className="font-display text-3xl font-bold tracking-tight text-white">Ofijan</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white">
              Ofijan Exams is your study companion for Ethiopia&apos;s university Exit Exam and GAT, with
              department-based practice, model exams and detailed explanations.
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              <a
                href="https://web.facebook.com/ofijanexitexams"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ofijan on Facebook (opens in a new tab)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white transition-colors hover:border-gold hover:bg-gold hover:text-[#211c46]"
              >
                <Facebook aria-hidden="true" className="h-4 w-4" />
              </a>
              <a
                href="https://youtube.com/@OfijanExams"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ofijan on YouTube (opens in a new tab)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white transition-colors hover:border-gold hover:bg-gold hover:text-[#211c46]"
              >
                <Youtube aria-hidden="true" className="h-4 w-4" />
              </a>
              <a
                href="https://t.me/ofijanexams"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ofijan on Telegram (opens in a new tab)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white transition-colors hover:border-gold hover:bg-gold hover:text-[#211c46]"
              >
                <Send aria-hidden="true" className="h-4 w-4" />
              </a>
              <a
                href="https://www.tiktok.com/@ofijan_exams"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ofijan on TikTok (opens in a new tab)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25 text-white transition-colors hover:border-gold hover:bg-gold hover:text-[#211c46]"
              >
                <Music aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-10">
            <div>
              <h2 className="mb-4 border-b border-white/20 pb-3 text-sm font-bold text-white">Quick Links</h2>
              <ul className="space-y-2.5">
                <li><Link href="/" className="text-sm text-white transition-colors hover:text-gold">Home</Link></li>
                <li><Link href="/about" className="text-sm text-white transition-colors hover:text-gold">About</Link></li>
                <li><Link href="/exams/exit-exam" className="text-sm text-white transition-colors hover:text-gold">Exit Exam Preparation</Link></li>
                <li><Link href="/exams/gat" className="text-sm text-white transition-colors hover:text-gold">GAT Preparation</Link></li>
                <li><Link href="/exams" className="text-sm text-white transition-colors hover:text-gold">All Exams</Link></li>
                <li><Link href="/blueprint" className="text-sm text-white transition-colors hover:text-gold">Blueprint</Link></li>
                <li><Link href="/guides" className="text-sm text-white transition-colors hover:text-gold">Preparation Guides</Link></li>
                <li><Link href="/leaderboard" className="text-sm text-white transition-colors hover:text-gold">Leaderboard</Link></li>
                <li><Link href="/pricing" className="text-sm text-white transition-colors hover:text-gold">Pricing</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="mb-4 border-b border-white/20 pb-3 text-sm font-bold text-white">Exam Categories</h2>
              <ul className="space-y-2.5">
                {EXAM_CATEGORY_LIST.filter((cat) => isStudentFacingCategory(cat.slug)).map((cat) => (
                  <li key={cat.slug}>
                    <Link href={examCategoryHref(cat.slug)} className="text-sm text-white transition-colors hover:text-gold">
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h2 className="mb-4 border-b border-white/20 pb-3 text-sm font-bold text-white">Connect With Us</h2>
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-1">
                <li>
                  <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 text-sm text-white transition-colors hover:text-gold">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 transition-colors group-hover:bg-gold group-hover:text-[#211c46]">
                      <Send className="h-4 w-4" />
                    </span>
                    <span>Telegram</span>
                  </a>
                </li>
                <li>
                  <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 text-sm text-white transition-colors hover:text-gold">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 transition-colors group-hover:bg-gold group-hover:text-[#211c46]">
                      <Facebook className="h-4 w-4" />
                    </span>
                    <span>Facebook</span>
                  </a>
                </li>
                <li>
                  <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 text-sm text-white transition-colors hover:text-gold">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 transition-colors group-hover:bg-gold group-hover:text-[#211c46]">
                      <Youtube className="h-4 w-4" />
                    </span>
                    <span>YouTube</span>
                  </a>
                </li>
                <li>
                  <a href="https://www.tiktok.com/@ofijan_exams" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 text-sm text-white transition-colors hover:text-gold">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 transition-colors group-hover:bg-gold group-hover:text-[#211c46]">
                      <Music className="h-4 w-4" />
                    </span>
                    <span>TikTok</span>
                  </a>
                </li>
              </ul>
              <div className="mt-8">
                <h2 className="mb-4 border-b border-white/20 pb-3 text-sm font-bold text-white">Support</h2>
                <Link href="/privacy" className="block py-1 text-sm text-white transition-colors hover:text-gold">Privacy Policy</Link>
                <Link href="/terms" className="block py-1 text-sm text-white transition-colors hover:text-gold">Terms of Service</Link>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t border-white/15 py-6 sm:flex-row sm:items-center">
          <p className="text-sm text-white">
            &copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span> Ofijan. All rights reserved.
          </p>
          <p className="text-xs text-white">Empowering Ethiopian students through quality exam preparation.</p>
        </div>
      </div>
    </footer>
  );
}
