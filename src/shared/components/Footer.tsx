"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Trophy, Mail, MessageCircle } from "lucide-react";
import { apiClient } from "../lib/apiClient";

export default function Footer() {
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    async function fetchCategories() {
      try {
        // Use index API for public category listing
        const catRes = await apiClient.index.getCategories();
        if (catRes.data && Array.isArray(catRes.data)) {
          const filtered = catRes.data.filter((c: any) => {
            const slug = (c.slug || c.name?.toLowerCase().replace(/\s+/g, '-')).toLowerCase();
            return !['real-exam', 'quiz', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(slug);
          });
          setCategories(filtered.slice(0, 6)); // Display up to 6 in footer
        }
      } catch (err) {
        // Silently fail - footer will show "No categories found"
        console.warn("Footer categories not available");
      }
    }
    fetchCategories();
  }, []);

  return (
    <footer className="bg-black text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg overflow-hidden">
                <img 
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ofijan-logo-pD6vXy8yXy8yXy8y.png" 
                  alt="Ofijan Logo" 
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-xl font-bold">Ofijan</span>
            </div>
            <p className="text-sm text-gray-400">Learn. Test. Compete.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/" className="hover:text-primary transition">Home</Link></li>
              <li><Link href="/scholarships" className="hover:text-primary transition">Scholarships</Link></li>
              <li><Link href="/leaderboard" className="hover:text-primary transition">Leaderboard</Link></li>
              <li><Link href="/login" className="hover:text-primary transition">Login</Link></li>
              <li><Link href="/register" className="hover:text-primary transition">Register</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Exam Categories</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              {categories.length > 0 ? (
                categories.map((cat) => {
                  const name = cat.name || '';
                  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/exams?$/, '').replace(/-$/, '');
                  let path = `/exams/${slug}`;

                  return (
                    <li key={cat.id || name}>
                      <Link href={path} className="hover:text-primary transition">
                        {name}
                      </Link>
                    </li>
                  );
                })
              ) : (
                <li className="text-gray-500 italic">No categories found</li>
              )}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex items-center gap-2"><Mail className="w-4 h-4" /><span>info@ofijan.com</span></li>
              <li className="flex items-center gap-2"><MessageCircle className="w-4 h-4" /><span>@ofijan_telegram</span></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t border-white/10 text-center text-sm text-gray-400">
          <p>&copy; 2026 Ofijan. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

