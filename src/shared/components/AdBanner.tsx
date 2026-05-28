import { useEffect, useState, useCallback } from 'react';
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
      <video
        src={mediaUrl}
        autoPlay muted loop playsInline
        className="w-full h-full object-cover"
      />
    );
  }

  if (mediaUrl) {
    return (
      <img
        src={mediaUrl}
        alt={ad.title}
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div className="text-center p-4">
      <p className="font-semibold text-gray-800">{ad.title}</p>
      {ad.description && (
        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{ad.description}</p>
      )}
    </div>
  );
}

function AdSlideshow({ ad }: { ad: Ad }) {
  const [current, setCurrent] = useState(0);
  const mediaItems = ad.media || [];
  const timer = ad.slideshow_timer || 5000;

  useEffect(() => {
    if (mediaItems.length < 2) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % mediaItems.length);
    }, timer);
    return () => clearInterval(interval);
  }, [mediaItems.length, timer]);

  if (mediaItems.length === 0) return <AdSlide ad={ad} />;

  const item = mediaItems[current];

  return (
    <div className="relative w-full h-full">
      {item.media_type === 'video' ? (
        <video src={item.url} autoPlay muted loop playsInline className="w-full h-full object-cover" />
      ) : (
        <img src={item.url} alt={ad.title} className="w-full h-full object-cover" />
      )}
      {mediaItems.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
          {mediaItems.map((_, i) => (
            <span key={i} className={`w-2 h-2 rounded-full ${i === current ? 'bg-white' : 'bg-white/50'}`} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdBanner({ position, className = '' }: AdBannerProps) {
  const [isPremium, setIsPremium] = useState(false);
  const [ads, setAds] = useState<Ad[]>([]);

  const checkPremium = useCallback(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        setIsPremium(!!(user.isPremium || user.premium_expires_at));
      } catch { /* ignore */ }
    }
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

  if (isPremium || ads.length === 0) return null;

  const ad = ads[0];
  const isSlideshow = ad.slideshow_enabled && ad.has_multiple_media;
  const dimensionClass = position === 'top' ? 'h-24 md:h-32' : position === 'sidebar' ? 'h-64' : 'h-48';

  if (ad.ad_type === 'text') {
    return (
      <div className={`bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20 rounded-lg p-4 ${className}`}>
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Sponsored</p>
        <p className="font-semibold text-gray-800">{ad.title}</p>
        {ad.description && <p className="text-sm text-gray-600 mt-1">{ad.description}</p>}
      </div>
    );
  }

  return (
    <div className={`${dimensionClass} rounded-lg overflow-hidden bg-gray-100 relative group ${className}`}>
      {isSlideshow ? (
        <AdSlideshow ad={ad} />
      ) : (
        <AdSlide ad={ad} />
      )}
      <div className="absolute top-1 right-1 bg-black/50 text-[10px] text-white px-1.5 py-0.5 rounded">
        Ad
      </div>
    </div>
  );
}

