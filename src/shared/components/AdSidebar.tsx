import { X, Sparkles, Play } from 'lucide-react';
import Image from 'next/image';
import { useState, useEffect, useCallback } from 'react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';

export default function AdSidebar() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [isPremium, setIsPremium] = useState(false);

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
    adsAPI.getActiveAds('sidebar').then((res) => {
      if (res.data && res.data.length > 0) {
        setAds(res.data as Ad[]);
      }
    });
  }, [isPremium]);

  if (isPremium) return null;

  const visible = ads.filter((a) => !dismissed.includes(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-purple-700 rounded-2xl p-5 text-white">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span className="text-xs font-semibold text-yellow-200 uppercase tracking-wider">Sponsored</span>
          </div>
          <h3 className="text-lg font-bold leading-tight">Featured Opportunities</h3>
          <p className="text-sm text-white/70 mt-1">Discover resources tailored for you</p>
        </div>
      </div>

      {visible.map((ad) => {
        const mediaUrl = ad.media?.[0]?.url || ad.media_url;
        const isVideo = ad.ad_type === 'video' && mediaUrl;

        return (
          <div
            key={ad.id}
            className="group bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg hover:border-primary/20 transition-all duration-300"
          >
            <div className="relative">
              {isVideo ? (
                <div className="relative h-36 bg-gray-900 overflow-hidden">
                  <video src={mediaUrl} autoPlay muted loop playsInline className="w-full h-full object-cover opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                      <Play className="w-5 h-5 text-white ml-0.5" />
                    </div>
                  </div>
                </div>
              ) : mediaUrl ? (
                <div className="relative h-36 overflow-hidden bg-gray-100">
                  <Image
                    src={mediaUrl}
                    alt={ad.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 768px) 100vw, 320px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                </div>
              ) : (
                <div className="h-20 bg-gradient-to-br from-primary/5 to-primary/10" />
              )}

              <button
                onClick={() => setDismissed((prev) => [...prev, ad.id])}
                className="absolute top-2 right-2 z-10 w-7 h-7 bg-black/40 hover:bg-black/70 backdrop-blur-sm rounded-full flex items-center justify-center transition opacity-0 group-hover:opacity-100"
                aria-label="Dismiss ad"
              >
                <X className="w-3.5 h-3.5 text-white" />
              </button>

              {!isVideo && mediaUrl && (
                <span className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm text-[10px] text-white px-2 py-0.5 rounded font-medium">Ad</span>
              )}
            </div>

            <div className="p-4">
              <h4 className="font-bold text-gray-900 text-sm leading-snug mb-1">{ad.title}</h4>
              {ad.description && (
                <p className="text-xs text-gray-500 line-clamp-2 mb-3">{ad.description}</p>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                <span className="text-[10px] text-gray-400">
                  {new Date(ad.expiration_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
                <span className="text-[10px] font-medium text-primary uppercase tracking-wider">Learn More →</span>
              </div>
            </div>
          </div>
        );
      })}

      <div className="bg-gradient-to-r from-gray-50 to-white border border-gray-100 rounded-2xl p-4">
        <p className="text-xs text-gray-500 text-center leading-relaxed">
          Ads help keep our platform free for students like you. <span className="text-primary font-medium">Go premium</span> to remove ads.
        </p>
      </div>
    </div>
  );
}
