"use client";

import { useEffect, useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import { X, ChevronRight, ExternalLink } from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';

export default function AdFooterBar() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
    adsAPI.getActiveAds('footer').then((res) => {
      if (res.data && res.data.length > 0) {
        setAds(res.data as Ad[]);
        setTimeout(() => setIsVisible(true), 1000);
      }
    });
  }, [isPremium]);

  // Auto-rotate every 60s
  useEffect(() => {
    if (ads.length <= 1 || isPremium || dismissed) return;
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % ads.length);
    }, 60000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [ads.length, isPremium, dismissed]);

  // Pause on tab inactive
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        if (timerRef.current) clearInterval(timerRef.current);
      } else {
        if (ads.length > 1 && !isPremium && !dismissed) {
          timerRef.current = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % ads.length);
          }, 60000);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [ads.length, isPremium, dismissed]);

  const handleClick = (ad: Ad) => {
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
    if (ads.length > 0 && ads[currentIndex]) {
      adsAPI.trackImpression(ads[currentIndex].id).catch(() => {});
    }
  }, [currentIndex, ads]);

  if (isPremium || dismissed || !isVisible || ads.length === 0) return null;

  const ad = ads[currentIndex % ads.length];
  if (!ad) return null;

  const mediaUrl = ad.media?.[0]?.url || ad.media_url;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 animate-[slideUp_0.4s_ease-out]">
      <div className="bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="max-w-7xl mx-auto px-4 py-2.5 sm:py-3 flex items-center gap-3">
          {/* Thumbnail */}
          {mediaUrl && (
            <div className="w-12 h-9 sm:w-16 sm:h-12 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100 cursor-pointer" onClick={() => handleClick(ad)}>
              <Image src={mediaUrl} alt={ad.title} width={64} height={48} className="w-full h-full object-cover" />
            </div>
          )}

          {/* Content */}
          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleClick(ad)}>
            <div className="flex items-center gap-2">
              <span className="text-[8px] sm:text-[9px] font-bold text-primary/70 uppercase tracking-widest">Sponsored</span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate leading-tight">{ad.title}</p>
            {ad.description && (
              <p className="text-[10px] sm:text-xs text-gray-500 truncate hidden sm:block">{ad.description}</p>
            )}
          </div>

          {/* CTA */}
          {ad.click_url && (
            <button
              onClick={() => handleClick(ad)}
              className="hidden sm:flex items-center gap-1 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold rounded-lg transition-colors flex-shrink-0"
            >
              {ad.cta_text || 'Learn More'}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Dismiss */}
          <button
            onClick={() => {
              setDismissed(true);
              setTimeout(() => {
                setDismissed(false);
                setIsVisible(false);
                setTimeout(() => setIsVisible(true), 300000);
              }, 600000);
            }}
            className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
