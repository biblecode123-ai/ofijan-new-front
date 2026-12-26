import Link from "next/link";
import { Facebook, Youtube, Music, Send, Linkedin } from "lucide-react";

/** Shared site footer using the homepage reference design on every route. */
export default function Footer() {
  return (
    <footer className="print:hidden bg-gradient-to-r from-[#30256f] to-[#111b3d] text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-9 px-4 pt-12 pb-24 sm:px-6 sm:py-12 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="max-w-xl">
          <p className="font-display text-2xl font-bold leading-snug sm:text-3xl">
            Learn, Study &amp; Test Your Limits with <span className="text-[#f5d65c]">Ofijan</span>
          </p>
          <p className="mt-4 text-xs font-medium tracking-wide text-white/70">© OFIN TECHNOLOGIES 2026</p>
        </div>
        <div className="flex flex-col gap-6 lg:items-end">
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-white/90">
            <Link href="/about" className="hover:text-[#f5d65c]">About Us</Link>
            <Link href="/terms" className="hover:text-[#f5d65c]">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-[#f5d65c]">Privacy Policy</Link>
          </nav>
          <div aria-label="Ofijan social media" className="flex items-center gap-3">
            <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on Telegram" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]"><Send className="h-4 w-4" aria-hidden="true" /></a>
            <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on YouTube" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]"><Youtube className="h-4 w-4" aria-hidden="true" /></a>
            <a href="https://www.linkedin.com/search/results/companies/?keywords=Ofijan" target="_blank" rel="noopener noreferrer" aria-label="Find Ofijan on LinkedIn" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]"><Linkedin className="h-4 w-4" aria-hidden="true" /></a>
            <a href="https://www.tiktok.com/@ofijan_exams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on TikTok" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]"><Music className="h-4 w-4" aria-hidden="true" /></a>
            <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on Facebook" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white hover:border-[#f5d65c] hover:text-[#f5d65c]"><Facebook className="h-4 w-4" aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
