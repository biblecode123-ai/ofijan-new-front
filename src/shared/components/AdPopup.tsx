"use client";

import { useEffect, useState, useCallback } from 'react';
import { X } from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';

export default function AdPopup() {
  const [ad, setAd] = useState<Ad | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  const checkPremium = useCallback(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      if (u.isPremium || u.premium_expires_at) setIsPremium(true);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    checkPremium();
  }, [checkPremium]);

  useEffect(() => {
    if (isPremium) return;
    adsAPI.getActiveAds('content').then((res) => {
      if (!res.data || res.data.length === 0) return;
      const popup = (res.data as Ad[]).find((a) => a.ad_type === 'popup');
      if (popup) setAd(popup);
    });
  }, [isPremium]);

  if (!ad || dismissed || isPremium) return null;

  const mediaUrl = ad.media?.[0]?.url || ad.media_url;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      <div className="relative max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-3 right-3 z-10 w-8 h-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center transition"
          aria-label="Close"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        {ad.ad_type === 'video' && mediaUrl ? (
          <video src={mediaUrl} autoPlay muted loop playsInline className="w-full h-56 object-cover" />
        ) : mediaUrl ? (
          <img src={mediaUrl} alt={ad.title} className="w-full h-56 object-cover" />
        ) : (
          <div className="h-24" />
        )}

        <div className="p-6">
          <p className="text-xs text-primary font-semibold uppercase tracking-wider">Sponsored</p>
          <h3 className="text-lg font-bold text-gray-900 mt-1">{ad.title}</h3>
          {ad.description && (
            <p className="text-sm text-gray-600 mt-2">{ad.description}</p>
          )}
          <button
            onClick={() => setDismissed(true)}
            className="mt-4 w-full py-2.5 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}