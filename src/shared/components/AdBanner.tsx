import { useEffect, useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import { X, ExternalLink, Play, Image as ImageIcon, ChevronRight } from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';

interface AdBannerProps {
  position: 'top' | 'sidebar' | 'in-content';
  className?: string;
  autoRotate?: boolean;
  rotateInterval?: number;
}

function getPlacement(position: string) {
  if (position === 'top') return 'header';
  if (position === 'in-content') return 'content';
  return 'sidebar';
}

function AdSlide({ ad, onAdClick }: { ad: Ad; onAdClick?: (ad: Ad) => void }) {
  const mediaUrl = ad.media?.[0]?.url || ad.media_url;

  const handleClick = () => {
    if (onAdClick) onAdClick(ad);
    if (ad.click_url) {
      if (ad.is_external_link) {
        window.open(ad.click_url, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = ad.click_url;
      }
    }
  };

  if (ad.ad_type === 'video' && mediaUrl) {
    return (
      <div className="relative w-full h-full cursor-pointer" onClick={handleClick}>
        <video src={mediaUrl} autoPlay muted loop playsInline className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/10" />
      </div>
    );
  }

  if (mediaUrl) {
    return (
      <div className="relative w-full h-full cursor-pointer" onClick={handleClick}>
        <Image src={mediaUrl} alt={ad.title} fill className="object-cover" sizes="100%" />
      </div>
    );
  }

  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10 p-6 cursor-pointer" onClick={handleClick}>
      <div className="text-center max-w-md">
        <p className="font-bold text-lg text-gray-900">{ad.title}</p>
        {ad.description && <p className="text-sm text-gray-600 mt-2 line-clamp-3">{ad.description}</p>}
        {ad.cta_text && (
          <span className="inline-flex items-center gap-1 mt-3 text-sm font-semibold text-primary">
            {ad.cta_text} <ChevronRight className="w-4 h-4" />
          </span>
        )}
      </div>
    </div>
  );
}

function AdSlideshow({ ad, onAdClick }: { ad: Ad; onAdClick?: (ad: Ad) => void }) {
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

  if (total === 0) return <AdSlide ad={ad} onAdClick={onAdClick} />;

  const item = mediaItems[current];

  return (
    <div className="relative w-full h-full">
      {item.media_type === 'video' ? (
        <video src={item.url} autoPlay muted loop playsInline className="w-full h-full object-cover" />
      ) : (
        <Image src={item.url} alt={ad.title} fill className="object-cover" sizes="100%" />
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

export default function AdBanner({ position, className = '', autoRotate = true, rotateInterval = 60000 }: AdBannerProps) {
  const [isPremium, setIsPremium] = useState(false);
  const [ads, setAds] = useState<Ad[]>([]);
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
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
    const placement = getPlacement(position);
    adsAPI.getActiveAds(placement).then((res) => {
      if (res.data && res.data.length > 0) {
        setAds(res.data as Ad[]);
      }
    });
  }, [position]);

  // Auto-rotate
  useEffect(() => {
    if (!autoRotate || ads.length <= 1 || isPremium) return;
    timerRef.current = setInterval(() => {
      setCurrentAdIndex((prev) => (prev + 1) % ads.length);
    }, rotateInterval);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoRotate, ads.length, rotateInterval, isPremium]);

  // Pause on tab inactive
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        if (timerRef.current) clearInterval(timerRef.current);
      } else {
        if (autoRotate && ads.length > 1 && !isPremium) {
          timerRef.current = setInterval(() => {
            setCurrentAdIndex((prev) => (prev + 1) % ads.length);
          }, rotateInterval);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [autoRotate, ads.length, rotateInterval, isPremium]);

  const handleAdClick = useCallback((ad: Ad) => {
    adsAPI.trackClick(ad.id).catch(() => {});
  }, []);

  const handleAdImpression = useCallback((ad: Ad) => {
    adsAPI.trackImpression(ad.id).catch(() => {});
  }, []);

  useEffect(() => {
    if (ads.length > 0 && ads[currentAdIndex]) {
      handleAdImpression(ads[currentAdIndex]);
    }
  }, [currentAdIndex, ads, handleAdImpression]);

  if (isPremium) return null;

  const visible = ads.filter((a) => !dismissed.includes(a.id));
  if (visible.length === 0) return null;

  if (position === 'top') {
    const activeAd = visible[currentAdIndex % visible.length] || visible[0];
    if (!activeAd) return null;
    const isSlideshow = activeAd.slideshow_enabled && activeAd.has_multiple_media;
    const mediaUrl = activeAd.media?.[0]?.url || activeAd.media_url;

    return (
      <div className={`relative ${className}`}>
        <div className="relative bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto flex items-stretch">
            <div className="flex-1 relative h-20 sm:h-24 md:h-28 lg:h-32 overflow-hidden">
              {activeAd.ad_type === 'text' ? (
                <div className="h-full flex items-center px-4 sm:px-6 bg-gradient-to-r from-primary/5 via-primary/[0.02] to-transparent cursor-pointer" onClick={() => handleAdClick(activeAd)}>
                  <div className="flex items-center gap-3 sm:gap-4 w-full">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 bg-primary/15 rounded-xl flex items-center justify-center flex-shrink-0">
                      <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate">{activeAd.title}</p>
                      {activeAd.description && <p className="text-[10px] sm:text-xs text-gray-500 truncate">{activeAd.description}</p>}
                    </div>
                    {activeAd.cta_text && (
                      <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-lg">
                        {activeAd.cta_text} <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <span className="text-[9px] sm:text-[10px] font-medium text-gray-400 uppercase tracking-wider bg-gray-100 px-2 py-1 rounded">Ad</span>
                  </div>
                </div>
              ) : (
                <>
                  {isSlideshow ? <AdSlideshow ad={activeAd} onAdClick={handleAdClick} /> : <AdSlide ad={activeAd} onAdClick={handleAdClick} />}
                  <div className="absolute top-2 left-2 bg-black/60 text-[9px] sm:text-[10px] text-white px-2 py-0.5 rounded font-medium backdrop-blur-sm">Ad</div>
                  {!isSlideshow && mediaUrl && (
                    <div className="absolute bottom-2 left-2 right-2">
                      <div className="bg-gradient-to-r from-black/70 to-transparent rounded-lg px-3 py-1.5">
                        <p className="text-[10px] sm:text-xs font-semibold text-white truncate">{activeAd.title}</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            <button
              onClick={() => setDismissed((prev) => [...prev, activeAd.id])}
              className="flex-shrink-0 w-7 sm:w-8 flex items-center justify-center bg-gray-50 hover:bg-gray-100 border-l border-gray-200 transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400" />
            </button>
          </div>
        </div>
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
                  <div className="flex-1 p-5 cursor-pointer" onClick={() => handleAdClick(ad)}>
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
                  <div className="relative w-32 sm:w-40 h-24 sm:h-28 flex-shrink-0 overflow-hidden bg-gray-100 cursor-pointer" onClick={() => handleAdClick(ad)}>
                    {isSlideshow ? <AdSlideshow ad={ad} onAdClick={handleAdClick} /> : <AdSlide ad={ad} onAdClick={handleAdClick} />}
                  </div>
                ) : null}
                <div className="flex-1 p-4 flex flex-col justify-center min-w-0 cursor-pointer" onClick={() => handleAdClick(ad)}>
                  <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">Sponsored</span>
                  <p className="text-sm font-bold text-gray-900 mt-0.5 line-clamp-1">{ad.title}</p>
                  {ad.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{ad.description}</p>}
                  {ad.cta_text && (
                    <span className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-primary">
                      {ad.cta_text} <ChevronRight className="w-3 h-3" />
                    </span>
                  )}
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
