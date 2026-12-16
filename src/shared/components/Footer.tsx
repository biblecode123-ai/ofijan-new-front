"use client";
import Link from "next/link";
import Image from "next/image";
import { Facebook, Youtube, Music, Send } from "lucide-react";
import { EXAM_CATEGORY_LIST, examCategoryHref, isStudentFacingCategory } from "@shared/lib/examCategories";

export default function Footer() {
  // Categories come from the shared examCategories module (single source of
  // truth for labels/slugs site-wide); hrefs handle the Quiz/Real Exam route
  // overrides via examCategoryHref.

  return (
    <footer className="bg-[#594fb6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg overflow-hidden">
                <Image 
                  src="/images/olml.png" 
                  alt="Ofijan Logo" 
                  width={40}
                  height={40}
                  priority
                  className="object-contain brightness-0 invert"
                />
              </div>
              <span className="text-2xl font-bold text-white">Ofijan</span>
            </div>
            <p className="text-white/90 text-sm leading-relaxed max-w-sm">
              Ofijan Exams is your study companion for Ethiopia&apos;s university Exit Exam and GAT, with department-based practice, model exams and detailed explanations.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on Facebook (opens in a new tab)" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Facebook aria-hidden="true" className="w-4 h-4 text-white group-hover:text-white" />
              </a>
              <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on YouTube (opens in a new tab)" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Youtube aria-hidden="true" className="w-4 h-4 text-white group-hover:text-white" />
              </a>
              <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on Telegram (opens in a new tab)" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Send aria-hidden="true" className="w-4 h-4 text-white group-hover:text-white" />
              </a>
              <a href="https://www.tiktok.com/@ofijan_exams" target="_blank" rel="noopener noreferrer" aria-label="Ofijan on TikTok (opens in a new tab)" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Music aria-hidden="true" className="w-4 h-4 text-white group-hover:text-white" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-5">Quick Links</h4>
            <ul className="space-y-3">
              <li><Link href="/" className="text-sm text-white/90 hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/about" className="text-sm text-white/90 hover:text-white transition-colors">About</Link></li>
              <li><Link href="/exams/exit-exam" className="text-sm text-white/90 hover:text-white transition-colors">Exit Exam Preparation</Link></li>
              <li><Link href="/exams/gat" className="text-sm text-white/90 hover:text-white transition-colors">GAT Preparation</Link></li>
              <li><Link href="/exams" className="text-sm text-white/90 hover:text-white transition-colors">All Exams</Link></li>
              <li><Link href="/blueprint" className="text-sm text-white/90 hover:text-white transition-colors">Blueprint</Link></li>
              <li><Link href="/leaderboard" className="text-sm text-white/90 hover:text-white transition-colors">Leaderboard</Link></li>
              <li><Link href="/pricing" className="text-sm text-white/90 hover:text-white transition-colors">Pricing</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-5">Exam Categories</h4>
            <ul className="space-y-3">
              {EXAM_CATEGORY_LIST.filter((cat) => isStudentFacingCategory(cat.slug)).map((cat) => (
                <li key={cat.slug}>
                  <Link href={examCategoryHref(cat.slug)} className="text-sm text-white/90 hover:text-white transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-5">Connect With Us</h4>
            <ul className="space-y-3.5">
              <li>
                <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/90 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Send className="w-4 h-4 text-white" />
                  </span>
                  <span>Telegram</span>
                </a>
              </li>
              <li>
                <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/90 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Facebook className="w-4 h-4 text-white" />
                  </span>
                  <span>Facebook</span>
                </a>
              </li>
              <li>
                <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/90 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Youtube className="w-4 h-4 text-white" />
                  </span>
                  <span>YouTube</span>
                </a>
              </li>
              <li>
                <a href="https://www.tiktok.com/@ofijan_exams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/90 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Music className="w-4 h-4 text-white" />
                  </span>
                  <span>TikTok</span>
                </a>
              </li>
            </ul>
            <div className="mt-6">
              <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-3">Support</h4>
              <Link href="/privacy" className="text-sm text-white/90 hover:text-white transition-colors block mb-2">Privacy Policy</Link>
              <Link href="/terms" className="text-sm text-white/90 hover:text-white transition-colors block">Terms of Service</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/90">&copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span> Ofijan. All rights reserved.</p>
          <p className="text-xs text-white/90">Empowering Ethiopian students through quality exam preparation.</p>
        </div>
      </div>
    </footer>
  );
}
