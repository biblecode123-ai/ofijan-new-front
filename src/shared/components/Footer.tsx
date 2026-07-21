"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Facebook, Youtube, Music, Send } from "lucide-react";
import { apiClient } from "../lib/apiClient";
import { useAuth } from "../contexts/AuthContext";

export default function Footer() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    const cached = typeof window !== 'undefined' ? sessionStorage.getItem('footer_categories') : null;
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCategories(parsed);
          return;
        }
      } catch {}
    }

    async function fetchCategories() {
      try {
        const catRes = await apiClient.index.getCategories();
        if (catRes.data && Array.isArray(catRes.data)) {
          const isPremium = !!(user?.is_premium);
          const filtered = catRes.data.filter((c: any) => {
            const slug = (c.slug || c.name?.toLowerCase().replace(/\s+/g, '-')).toLowerCase();
            if (slug.includes('quiz')) return isPremium;
            return !['real-exam', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(slug);
          });
          const sliced = filtered.slice(0, 6);
          setCategories(sliced);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('footer_categories', JSON.stringify(sliced));
          }
        }
      } catch (err) {
        console.warn("Footer categories not available");
      }
    }
    fetchCategories();
  }, [user?.is_premium]);

  return (
    <footer className="bg-[#594fb6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg overflow-hidden">
                <img 
                  src="/images/olml.png" 
                  alt="Ofijan Logo" 
                  className="w-full h-full object-contain brightness-0 invert"
                />
              </div>
              <span className="text-2xl font-bold text-white">Ofijan</span>
            </div>
            <p className="text-white/70 text-sm leading-relaxed max-w-sm">
              Ethiopia&apos;s Ultimate Online Exam Bank. Prepare with confidence using our expertly curated questions for national exit exams.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Facebook className="w-4 h-4 text-white group-hover:text-white" />
              </a>
              <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Youtube className="w-4 h-4 text-white group-hover:text-white" />
              </a>
              <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Send className="w-4 h-4 text-white group-hover:text-white" />
              </a>
              <a href="https://www.tiktok.com/@ofijan.com" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors group">
                <Music className="w-4 h-4 text-white group-hover:text-white" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-5">Quick Links</h4>
            <ul className="space-y-3">
              <li><Link href="/" className="text-sm text-white/60 hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/about" className="text-sm text-white/60 hover:text-white transition-colors">About</Link></li>
              <li><Link href="/exams" className="text-sm text-white/60 hover:text-white transition-colors">Exams</Link></li>
              <li><Link href="/leaderboard" className="text-sm text-white/60 hover:text-white transition-colors">Leaderboard</Link></li>
              <li><Link href="/pricing" className="text-sm text-white/60 hover:text-white transition-colors">Pricing</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-5">Exam Categories</h4>
            <ul className="space-y-3">
              {categories.length > 0 ? (
                categories.map((cat) => {
                  const name = cat.name || '';
                  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/exams?$/, '').replace(/-$/, '');
                  return (
                    <li key={cat.id || name}>
                      <Link href={`/exams/${slug}`} className="text-sm text-white/60 hover:text-white transition-colors">
                        {name}
                      </Link>
                    </li>
                  );
                })
              ) : (
                <>
                  <li><Link href="/exams/grade-8" className="text-sm text-white/60 hover:text-white">Grade 8</Link></li>
                  <li><Link href="/exams/grade-12" className="text-sm text-white/60 hover:text-white">Grade 12</Link></li>
                  <li><Link href="/exams/coc" className="text-sm text-white/60 hover:text-white">COC</Link></li>
                  <li><Link href="/exams/exit-exam" className="text-sm text-white/60 hover:text-white">Exit Exam</Link></li>
                  <li><Link href="/exams/gat" className="text-sm text-white/60 hover:text-white">GAT</Link></li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-5">Connect With Us</h4>
            <ul className="space-y-3.5">
              <li>
                <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/60 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Send className="w-4 h-4 text-white" />
                  </span>
                  <span>Telegram</span>
                </a>
              </li>
              <li>
                <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/60 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Facebook className="w-4 h-4 text-white" />
                  </span>
                  <span>Facebook</span>
                </a>
              </li>
              <li>
                <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/60 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Youtube className="w-4 h-4 text-white" />
                  </span>
                  <span>YouTube</span>
                </a>
              </li>
              <li>
                <a href="https://www.tiktok.com/@ofijan.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-white/60 hover:text-white transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                    <Music className="w-4 h-4 text-white" />
                  </span>
                  <span>TikTok</span>
                </a>
              </li>
            </ul>
            <div className="mt-6">
              <h4 className="text-sm font-bold text-white/90 uppercase tracking-wider mb-3">Support</h4>
              <Link href="/privacy" className="text-sm text-white/60 hover:text-white transition-colors block mb-2">Privacy Policy</Link>
              <Link href="/terms" className="text-sm text-white/60 hover:text-white transition-colors block">Terms of Service</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/40">&copy; {new Date().getFullYear()} Ofijan. All rights reserved.</p>
          <p className="text-xs text-white/40">Empowering Ethiopian students through quality exam preparation.</p>
        </div>
      </div>
    </footer>
  );
}
