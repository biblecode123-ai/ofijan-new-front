"use client";

import { useEffect, useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import { X, Minus, Sparkles, GraduationCap, Briefcase, Calendar, BookOpen } from 'lucide-react';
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
  scholarship: 'from-blue-500 to-indigo-500',
  internship: 'from-green-500 to-emerald-500',
  job: 'from-amber-500 to-orange-500',
  event: 'from-purple-500 to-violet-500',
  training: 'from-teal-500 to-cyan-500',
  workshop: 'from-pink-500 to-rose-500',
  course: 'from-indigo-500 to-blue-500',
  book: 'from-emerald-500 to-green-500',
  announcement: 'from-red-500 to-pink-500',
  promotion: 'from-amber-500 to-yellow-500',
  general: 'from-primary to-primary-dark',
};

export default function FloatingOpportunity() {
  const [ad, setAd] = useState<Ad | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const checkPremium = useCallback(() => {
    try {
      if (typeof window === 'undefined') return;
      const userStr = localStorage.getItem('user');
      if (!userStr) return;
      const u = JSON.parse(userStr);
      if (u.is_premium || u.isPremium || u.premium_expires_at) setIsPremium(true);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    checkPremium();
    window.addEventListener('profile-updated', checkPremium);
    return () => window.removeEventListener('profile-updated', checkPremium);
  }, [checkPremium]);

  useEffect(() => {
    if (isPremium) return;

    const STORAGE_KEY = 'floating_opportunity_dismissed';
    const dismissedData = localStorage.getItem(STORAGE_KEY);
    if (dismissedData) {
      try {
        const { adId, until } = JSON.parse(dismissedData);
        if (Date.now() < until) {
          setIsDismissed(true);
          return;
        }
      } catch { /* ignore */ }
    }

    timerRef.current = setTimeout(() => {
      adsAPI.getActiveAds('content').then((res) => {
        if (!res.data || res.data.length === 0) return;
        const opportunities = (res.data as Ad[]).filter((a) =>
          ['scholarship', 'internship', 'job', 'event', 'training', 'workshop', 'course', 'book', 'announcement'].includes(a.category || '') ||
          a.ad_type === 'popup'
        );
        if (opportunities.length > 0) {
          setAd(opportunities[0]);
          setIsVisible(true);
        }
      });
    }, 15000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPremium]);

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
    if (ad) {
      localStorage.setItem('floating_opportunity_dismissed', JSON.stringify({
        adId: ad.id,
        until: Date.now() + 3600000,
      }));
    }
  };

  const handleMinimize = () => {
    setIsMinimized(true);
  };

  const handleExpand = () => {
    setIsMinimized(false);
  };

  const handleClick = () => {
    if (!ad) return;
    adsAPI.trackClick(ad.id).catch(() => {});
    if (ad.click_url) {
      if (ad.is_external_link) {
        window.open(ad.click_url, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = ad.click_url;
      }
    }
  };

  useEffect(() => {
    if (ad && isVisible) {
      adsAPI.trackImpression(ad.id).catch(() => {});
    }
  }, [ad, isVisible]);

  if (isPremium || isDismissed || !isVisible || !ad) return null;

  const category = (ad.category || 'general') as AdCategory;
  const Icon = categoryIcons[category] || Sparkles;
  const gradient = categoryColors[category] || categoryColors.general;

  if (isMinimized) {
    return (
      <div className="fixed bottom-20 right-4 sm:right-6 z-40 animate-[bounceIn_0.4s_ease-out]">
        <button
          onClick={handleExpand}
          className={`w-14 h-14 bg-gradient-to-br ${gradient} rounded-full shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform`}
          title={ad.title}
        >
          <Icon className="w-6 h-6" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 right-4 sm:right-6 z-40 w-80 max-w-[calc(100vw-2rem)] animate-[slideIn_0.4s_ease-out]">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
        {/* Header gradient */}
        <div className={`bg-gradient-to-r ${gradient} px-4 py-3 flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-white" />
            <span className="text-[10px] font-bold text-white/80 uppercase tracking-wider">
              {category}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleMinimize}
              className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
              aria-label="Minimize"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleDismiss}
              className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {ad.media_url && (
            <div className="w-full h-32 rounded-xl overflow-hidden mb-3 bg-gray-100 cursor-pointer" onClick={handleClick}>
              <Image src={ad.media_url} alt={ad.title} width={320} height={128} className="w-full h-full object-cover" />
            </div>
          )}
          <h4 className="font-bold text-gray-900 text-sm leading-snug mb-1">{ad.title}</h4>
          {ad.description && (
            <p className="text-xs text-gray-500 line-clamp-2 mb-3">{ad.description}</p>
          )}
          {ad.click_url && (
            <button
              onClick={handleClick}
              className="w-full py-2 bg-gray-900 hover:bg-primary text-white text-xs font-semibold rounded-xl transition-colors"
            >
              {ad.cta_text || 'Learn More'}
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%) scale(0.9); opacity: 0; }
          to { transform: translateX(0) scale(1); opacity: 1; }
        }
        @keyframes bounceIn {
          from { transform: scale(0); opacity: 0; }
          50% { transform: scale(1.1); }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
