import { useEffect, useState, useCallback } from 'react';
import { X, ExternalLink, Play, Image as ImageIcon } from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';

interface AdBannerProps {
  position: 'top' | 'sidebar' | 'in-content';
  className?: string;
}

function getPlacement(position: string) {
  if (position === 'top') return 'header';
  if (position === 'in-content') return 'content';
  return 'sidebar';
}

function AdSlide({ ad }: { ad: Ad }) {
  const mediaUrl = ad.media?.[0]?.url || ad.media_url;

  if (ad.ad_type === 'video' && mediaUrl) {
    return (
      <div className="relative w-full h-full">
        <video src={mediaUrl} autoPlay muted loop playsInline className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/10" />
      </div>
    );
  }

  if (mediaUrl) {
    return (
      <img src={mediaUrl} alt={ad.title} className="w-full h-full object-cover" />
    );
  }

  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10 p-6">
      <div className="text-center max-w-md">
        <p className="font-bold text-lg text-gray-900">{ad.title}</p>
        {ad.description && <p className="text-sm text-gray-600 mt-2 line-clamp-3">{ad.description}</p>}
      </div>
    </div>
  );
}

function AdSlideshow({ ad }: { ad: Ad }) {
  const [current, setCurrent] = useState(0);
  const mediaItems = ad.media || [];
  const timer = ad.slideshow_timer || 5000;
  const total = mediaItems.length;

  useEffect(() => {
    if (total < 2) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % total);
    }, timer);
    return () => clearInterval(interval);
  }, [total, timer]);

  if (total === 0) return <AdSlide ad={ad} />;

  const item = mediaItems[current];

  return (
    <div className="relative w-full h-full">
      {item.media_type === 'video' ? (
        <video src={item.url} autoPlay muted loop playsInline className="w-full h-full object-cover" />
      ) : (
        <img src={item.url} alt={ad.title} className="w-full h-full object-cover" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      {total > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {Array.from({ length: total }).map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-2 h-2 rounded-full transition-all ${i === current ? 'bg-white w-5' : 'bg-white/50 hover:bg-white/70'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdBanner({ position, className = '' }: AdBannerProps) {
  const [isPremium, setIsPremium] = useState(false);
  const [ads, setAds] = useState<Ad[]>([]);
  const [dismissed, setDismissed] = useState<number[]>([]);

  const checkPremium = useCallback(() => {
    try {
      if (typeof window === 'undefined') return;
      const userStr = localStorage.getItem('user');
      if (!userStr) return;
      const u = JSON.parse(userStr);
      if (u.is_premium || u.premium_expires_at) setIsPremium(true);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    checkPremium();
    window.addEventListener('profile-updated', checkPremium);
    return () => window.removeEventListener('profile-updated', checkPremium);
  }, [checkPremium]);

  useEffect(() => {
    const placement = getPlacement(position);
    adsAPI.getActiveAds(placement).then((res) => {
      if (res.data && res.data.length > 0) {
        setAds(res.data as Ad[]);
      }
    });
  }, [position]);

  if (isPremium) return null;

  const visible = ads.filter((a) => !dismissed.includes(a.id));
  if (visible.length === 0) return null;

  if (position === 'top') {
    return (
      <div className={`relative ${className}`}>
        {visible.map((ad) => {
          const isSlideshow = ad.slideshow_enabled && ad.has_multiple_media;
          const mediaUrl = ad.media?.[0]?.url || ad.media_url;
          return (
            <div key={ad.id} className="relative bg-white border-b border-gray-200">
              <div className="max-w-7xl mx-auto flex items-stretch">
                <div className="flex-1 relative h-24 md:h-28 lg:h-32 overflow-hidden">
                  {ad.ad_type === 'text' ? (
                    <div className="h-full flex items-center px-6 bg-gradient-to-r from-primary/5 via-primary/[0.02] to-transparent">
                      <div className="flex items-center gap-4 w-full">
                        <div className="w-10 h-10 bg-primary/15 rounded-xl flex items-center justify-center flex-shrink-0">
                          <ImageIcon className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{ad.title}</p>
                          {ad.description && <p className="text-xs text-gray-500 truncate">{ad.description}</p>}
                        </div>
                        <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wider bg-gray-100 px-2 py-1 rounded">Ad</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      {isSlideshow ? <AdSlideshow ad={ad} /> : <AdSlide ad={ad} />}
                      <div className="absolute top-2 left-2 bg-black/60 text-[10px] text-white px-2 py-0.5 rounded font-medium backdrop-blur-sm">Ad</div>
                      {!isSlideshow && mediaUrl && (
                        <div className="absolute bottom-2 left-2 right-2">
                          <div className="bg-gradient-to-r from-black/70 to-transparent rounded-lg px-3 py-1.5">
                            <p className="text-xs font-semibold text-white truncate">{ad.title}</p>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
                <button
                  onClick={() => setDismissed((prev) => [...prev, ad.id])}
                  className="flex-shrink-0 w-8 flex items-center justify-center bg-gray-50 hover:bg-gray-100 border-l border-gray-200 transition-colors"
                  aria-label="Dismiss"
                >
                  <X className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (position === 'in-content') {
    return (
      <div className={`space-y-3 ${className}`}>
        {visible.map((ad) => {
          const isSlideshow = ad.slideshow_enabled && ad.has_multiple_media;
          const mediaUrl = ad.media?.[0]?.url || ad.media_url;
          return (
            <div key={ad.id} className="group relative bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
              <div className="flex items-stretch">
                {ad.ad_type === 'text' ? (
                  <div className="flex-1 p-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                        <ImageIcon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-900">{ad.title}</p>
                        {ad.description && <p className="text-xs text-gray-500 mt-0.5">{ad.description}</p>}
                      </div>
                    </div>
                  </div>
                ) : mediaUrl ? (
                  <div className="relative w-32 sm:w-40 h-24 sm:h-28 flex-shrink-0 overflow-hidden bg-gray-100">
                    {isSlideshow ? <AdSlideshow ad={ad} /> : <AdSlide ad={ad} />}
                  </div>
                ) : null}
                <div className="flex-1 p-4 flex flex-col justify-center min-w-0">
                  <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">Sponsored</span>
                  <p className="text-sm font-bold text-gray-900 mt-0.5 line-clamp-1">{ad.title}</p>
                  {ad.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{ad.description}</p>}
                </div>
                <button
                  onClick={() => setDismissed((prev) => [...prev, ad.id])}
                  className="absolute top-2 right-2 w-6 h-6 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center transition opacity-0 group-hover:opacity-100"
                  aria-label="Dismiss"
                >
                  <X className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return null;
}
