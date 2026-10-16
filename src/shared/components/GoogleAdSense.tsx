"use client";

import { useEffect } from 'react';
import { adsenseClientId } from '@shared/lib/config';

interface GoogleAdSenseProps {
  slot: string;
  format?: 'auto' | 'rectangle' | 'horizontal' | 'vertical';
  responsive?: boolean;
  layout?: string;
  className?: string;
  style?: React.CSSProperties;
  align?: 'left' | 'center' | 'right';
  priority?: boolean;
}

export default function GoogleAdSense({
  slot,
  format = 'auto',
  responsive = true,
  layout,
  className = '',
  style = {},
  align = 'center',
  priority = false,
}: GoogleAdSenseProps) {
  useEffect(() => {
    const timeout = setTimeout(() => {
      try {
        if (typeof window !== 'undefined' && (window as any).adsbygoogle) {
          ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
        }
      } catch (e) {
        console.error('AdSense error:', e);
      }
    }, 100);

    return () => clearTimeout(timeout);
  }, []);

  return (
    <div
      className={`adsense-wrapper ${className} ${priority ? 'priority' : ''}`}
      style={{ textAlign: align }}
    >
      <ins
        className="adsbygoogle"
        style={{
          display: 'block',
          margin: '0 auto',
          minHeight: priority ? '250px' : '120px',
          width: '100%',
          ...style,
        }}
        data-ad-client={adsenseClientId}
        data-ad-slot={slot}
        data-ad-format={format}
        data-ad-layout={layout}
        data-full-width-responsive={responsive.toString()}
      />
    </div>
  );
}
