import { X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';

export default function AdSidebar() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [dismissed, setDismissed] = useState<number[]>([]);

  useEffect(() => {
    adsAPI.getActiveAds('sidebar').then((res) => {
      if (res.data && res.data.length > 0) {
        setAds(res.data as Ad[]);
      }
    });
  }, []);

  const visible = ads.filter((a) => !dismissed.includes(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-primary to-primary-dark rounded-xl p-4 text-white">
        <h3 className="font-bold text-lg">Sponsored</h3>
        <p className="text-sm text-white/80">Featured opportunities for you</p>
      </div>

      {visible.map((ad) => {
        const mediaUrl = ad.media?.[0]?.url || ad.media_url;
        return (
          <div
            key={ad.id}
            className="bg-card-bg border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all group relative"
          >
            <button
              onClick={() => setDismissed((prev) => [...prev, ad.id])}
              className="absolute top-2 right-2 z-10 w-6 h-6 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center transition opacity-0 group-hover:opacity-100"
              aria-label="Dismiss ad"
            >
              <X className="w-4 h-4 text-white" />
            </button>

            {ad.ad_type === 'video' && mediaUrl ? (
              <video
                src={mediaUrl}
                autoPlay muted loop playsInline
                className="w-full h-32 object-cover"
              />
            ) : mediaUrl ? (
              <div className="relative h-32 overflow-hidden bg-gray-200">
                <img
                  src={mediaUrl}
                  alt={ad.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              </div>
            ) : null}

            <div className="p-4">
              <h4 className="font-bold text-black mb-1 text-sm">{ad.title}</h4>
              <p className="text-xs text-gray-600 mb-3 line-clamp-2">{ad.description}</p>

              <p className="text-xs text-gray-400 mt-2 text-center">
                Expires: {new Date(ad.expiration_date).toLocaleDateString()}
              </p>
            </div>
          </div>
        );
      })}

      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
        <p className="text-xs text-gray-600 text-center">
          These ads help us provide free educational content.
        </p>
      </div>
    </div>
  );
}

