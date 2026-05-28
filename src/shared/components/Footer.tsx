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
    async function fetchCategories() {
      try {
        const catRes = await apiClient.index.getCategories();
        if (catRes.data && Array.isArray(catRes.data)) {
          const isPremium = !!(user?.is_premium);
          const filtered = catRes.data.filter((c: any) => {
            const slug = (c.slug || c.name?.toLowerCase().replace(/\s+/g, '-')).toLowerCase();
            // Quiz category is premium-only
            if (slug.includes('quiz')) return isPremium;
            return !['real-exam', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(slug);
          });
          setCategories(filtered.slice(0, 6));
        }
      } catch (err) {
        console.warn("Footer categories not available");
      }
    }
    fetchCategories();
  }, [user?.is_premium]);

  return (
    <footer className="bg-white border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg overflow-hidden">
                <img 
                  src="/ofijan-logo.svg" 
                  alt="Ofijan Logo" 
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-2xl font-bold" style={{ color: '#594fb6' }}>Ofijan</span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed max-w-sm">
              Ethiopia&apos;s Ultimate Online Exam Bank. Prepare with confidence using our expertly curated questions for national exit exams.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-gray-100 hover:bg-[#594fb6] flex items-center justify-center transition-colors group">
                <Facebook className="w-4 h-4 text-gray-500 group-hover:text-white" />
              </a>
              <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-gray-100 hover:bg-[#594fb6] flex items-center justify-center transition-colors group">
                <Youtube className="w-4 h-4 text-gray-500 group-hover:text-white" />
              </a>
              <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-gray-100 hover:bg-[#594fb6] flex items-center justify-center transition-colors group">
                <Send className="w-4 h-4 text-gray-500 group-hover:text-white" />
              </a>
              <a href="https://www.tiktok.com/@ofijan.com" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-gray-100 hover:bg-[#594fb6] flex items-center justify-center transition-colors group">
                <Music className="w-4 h-4 text-gray-500 group-hover:text-white" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-5">Quick Links</h4>
            <ul className="space-y-3">
              <li><Link href="/" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors">Home</Link></li>
              <li><Link href="/about" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors">About</Link></li>
              <li><Link href="/exams" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors">Exams</Link></li>
              <li><Link href="/scholarships" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors">Scholarships</Link></li>
              <li><Link href="/leaderboard" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors">Leaderboard</Link></li>
              <li><Link href="/pricing" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors">Pricing</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-5">Exam Categories</h4>
            <ul className="space-y-3">
              {categories.length > 0 ? (
                categories.map((cat) => {
                  const name = cat.name || '';
                  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/exams?$/, '').replace(/-$/, '');
                  return (
                    <li key={cat.id || name}>
                      <Link href={`/exams/${slug}`} className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors">
                        {name}
                      </Link>
                    </li>
                  );
                })
              ) : (
                <>
                  <li><Link href="/exams/grade-8" className="text-sm text-gray-500 hover:text-[#594fb6]">Grade 8</Link></li>
                  <li><Link href="/exams/grade-12" className="text-sm text-gray-500 hover:text-[#594fb6]">Grade 12</Link></li>
                  <li><Link href="/exams/coc" className="text-sm text-gray-500 hover:text-[#594fb6]">COC</Link></li>
                  <li><Link href="/exams/exit-exam" className="text-sm text-gray-500 hover:text-[#594fb6]">Exit Exam</Link></li>
                  <li><Link href="/exams/gat" className="text-sm text-gray-500 hover:text-[#594fb6]">GAT</Link></li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-5">Connect With Us</h4>
            <ul className="space-y-3.5">
              <li>
                <a href="https://t.me/ofijanexams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-gray-500 hover:text-[#594fb6] transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-[#594fb6] flex items-center justify-center transition-colors">
                    <Send className="w-4 h-4 text-gray-500 group-hover:text-white" />
                  </span>
                  <span>Telegram</span>
                </a>
              </li>
              <li>
                <a href="https://web.facebook.com/ofijanexitexams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-gray-500 hover:text-[#594fb6] transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-[#594fb6] flex items-center justify-center transition-colors">
                    <Facebook className="w-4 h-4 text-gray-500 group-hover:text-white" />
                  </span>
                  <span>Facebook</span>
                </a>
              </li>
              <li>
                <a href="https://youtube.com/@OfijanExams" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-gray-500 hover:text-[#594fb6] transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-[#594fb6] flex items-center justify-center transition-colors">
                    <Youtube className="w-4 h-4 text-gray-500 group-hover:text-white" />
                  </span>
                  <span>YouTube</span>
                </a>
              </li>
              <li>
                <a href="https://www.tiktok.com/@ofijan.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-sm text-gray-500 hover:text-[#594fb6] transition-colors group">
                  <span className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-[#594fb6] flex items-center justify-center transition-colors">
                    <Music className="w-4 h-4 text-gray-500 group-hover:text-white" />
                  </span>
                  <span>TikTok</span>
                </a>
              </li>
            </ul>
            <div className="mt-6">
              <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-3">Support</h4>
              <Link href="/privacy" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors block mb-2">Privacy Policy</Link>
              <Link href="/terms" className="text-sm text-gray-500 hover:text-[#594fb6] transition-colors block">Terms of Service</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-400">&copy; {new Date().getFullYear()} Ofijan. All rights reserved.</p>
          <p className="text-xs text-gray-400">Empowering Ethiopian students through quality exam preparation.</p>
        </div>
      </div>
    </footer>
  );
}
