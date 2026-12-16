"use client";

import { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { X, Sparkles, Clock } from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';
import { claimAutoPopup } from '@shared/lib/popupBudget';

export default function AdPopup() {
  const [ad, setAd] = useState<Ad | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [canMount, setCanMount] = useState(false);
  // Only one popup opens by itself per visit (see popupBudget).
  const [allowed, setAllowed] = useState(false);

  const checkPremium = useCallback(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      if (u.is_premium || u.isPremium || u.premium_expires_at) setIsPremium(true);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    checkPremium();
    const delay = setTimeout(() => setCanMount(true), 5000);
    return () => clearTimeout(delay);
  }, [checkPremium]);

  useEffect(() => {
    if (isPremium) return;

    const cached = sessionStorage.getItem('popup_ad');
    if (cached) {
      try { setAd(JSON.parse(cached)); return; } catch {}
    }

    adsAPI.getActiveAds('content').then((res) => {
      if (!res.data || res.data.length === 0) return;
      const popup = (res.data as Ad[]).find((a) => a.ad_type === 'popup');
      if (popup) {
        setAd(popup);
        sessionStorage.setItem('popup_ad', JSON.stringify(popup));
      }
    });
  }, [isPremium]);

  useEffect(() => {
    if (!canMount || !ad || isPremium || allowed) return;
    const id = setTimeout(() => setAllowed(claimAutoPopup('ad')), 0);
    return () => clearTimeout(id);
  }, [canMount, ad, isPremium, allowed]);

  if (!canMount || !ad || dismissed || isPremium || !allowed) return null;

  const mediaUrl = ad.media?.[0]?.url || ad.media_url;
  const isVideo = ad.ad_type === 'video' && mediaUrl;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative max-w-lg w-full bg-white rounded-3xl shadow-2xl overflow-hidden animate-[fadeIn_0.3s_ease-out,scaleIn_0.3s_ease-out]">
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-4 right-4 z-20 w-9 h-9 bg-black/30 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center transition-all hover:scale-105"
          aria-label="Close"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        <div className="relative">
          {isVideo ? (
            <div className="relative h-64 bg-gray-900">
              <video src={mediaUrl} autoPlay muted loop playsInline className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            </div>
          ) : mediaUrl ? (
            <div className="relative h-64 bg-gray-100">
              <Image src={mediaUrl} alt={ad.title} fill className="object-cover" sizes="(max-width: 640px) 100vw, 512px" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            </div>
          ) : (
            <div className="h-20 bg-gradient-to-br from-primary/5 to-primary/10" />
          )}

          <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-black/40 backdrop-blur-sm text-white text-[10px] font-semibold px-3 py-1.5 rounded-full uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-yellow-300" />
            Sponsored
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <h3 className="text-xl font-bold text-gray-900 leading-tight">{ad.title}</h3>
          {ad.description && (
            <p className="text-sm text-gray-600 mt-3 leading-relaxed">{ad.description}</p>
          )}

          <div className="flex items-center gap-2 mt-4 text-xs text-gray-400">
            <Clock className="w-3.5 h-3.5" />
            <span>Offer ends {new Date(ad.expiration_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
          </div>

          <button
            onClick={() => setDismissed(true)}
            className="mt-6 w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            Continue to Site
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.95); }
          to { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
