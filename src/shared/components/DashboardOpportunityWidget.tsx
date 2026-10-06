"use client";

import { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { GraduationCap, Briefcase, Calendar, BookOpen, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad, AdCategory } from '@shared/lib/apiTypes';

const categoryIcons: Record<string, any> = {
  scholarship: GraduationCap,
  internship: Briefcase,
  job: Briefcase,
  event: Calendar,
  training: BookOpen,
  workshop: BookOpen,
  course: BookOpen,
  book: BookOpen,
  announcement: Sparkles,
  promotion: Sparkles,
  general: Sparkles,
};

const categoryColors: Record<string, string> = {
  scholarship: 'bg-blue-100 text-blue-700',
  internship: 'bg-green-100 text-green-700',
  job: 'bg-amber-100 text-amber-700',
  event: 'bg-purple-100 text-purple-700',
  training: 'bg-teal-100 text-teal-700',
  workshop: 'bg-pink-100 text-pink-700',
  course: 'bg-indigo-100 text-indigo-700',
  book: 'bg-emerald-100 text-emerald-700',
  announcement: 'bg-red-100 text-red-700',
  promotion: 'bg-amber-100 text-amber-700',
  general: 'bg-primary/10 text-primary',
};

interface DashboardOpportunityWidgetProps {
  maxItems?: number;
  title?: string;
}

export default function DashboardOpportunityWidget({
  maxItems = 4,
  title = 'Opportunities for You',
}: DashboardOpportunityWidgetProps) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAds = async () => {
      try {
        const placements = ['sidebar', 'content', 'header'];
        const results = await Promise.allSettled(
          placements.map(p => adsAPI.getActiveAds(p))
        );
        const allAds: Ad[] = [];
        results.forEach(r => {
          if (r.status === 'fulfilled' && r.value.data) {
            allAds.push(...(r.value.data as Ad[]));
          }
        });
        const unique = Array.from(new Map(allAds.map(a => [a.id, a])).values());
        const now = new Date();
        const valid = unique.filter(a => {
          try {
            const exp = new Date(a.expiration_date);
            return exp > now;
          } catch { return true; }
        });
        setAds(valid.slice(0, maxItems));
      } catch (e) {
        // Opportunities fetch failed - widget will remain hidden
      } finally {
        setLoading(false);
      }
    };
    fetchAds();
  }, [maxItems]);

  if (loading || ads.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="font-bold text-gray-900 text-sm">{title}</h3>
        </div>
        <Link href="/opportunities" className="text-xs font-semibold text-primary flex items-center gap-1 hover:gap-2 transition-all">
          View All <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="divide-y divide-gray-50">
        {ads.map(ad => {
          const cat = (ad.category || 'general') as string;
          const Icon = categoryIcons[cat] || Sparkles;
          const colorClass = categoryColors[cat] || categoryColors.general;
          const mediaUrl = ad.media?.[0]?.url || ad.media_url;
          return (
            <div
              key={ad.id}
              className="px-5 py-3.5 flex items-center gap-3 hover:bg-gray-50/50 transition-colors cursor-pointer"
              onClick={() => {
                if (ad.click_url) {
                  adsAPI.trackClick(ad.id);
                  window.open(ad.click_url, '_blank', 'noopener,noreferrer');
                }
              }}
            >
              {mediaUrl ? (
                <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                  <Image src={mediaUrl} alt={ad.title} width={40} height={40} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                  <Icon className="w-5 h-5" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{ad.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${colorClass} px-1.5 py-0.5 rounded`}>
                    {cat}
                  </span>
                  <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {new Date(ad.expiration_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
