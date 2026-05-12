"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '../lib/apiClient';

export const useTrafficTracker = (contentType: 'exam' | 'blog' | 'scholarship' | 'static', categorySlug?: string) => {
  useEffect(() => {
    const track = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const source = searchParams.get('source') || 'direct';

      try {
        // Track locally or send to API
        console.log('Tracking Traffic:', {
          content_type: contentType,
          category_slug: categorySlug,
          page: window.location.pathname,
          source
        });

        // Uncomment to enable backend tracking
        /*
        await fetch('https://ofijan.barakaagroplc.com/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content_type: contentType,
            category_slug: categorySlug,
            page: window.location.pathname,
            source
          })
        });
        */
      } catch (err) {
        console.error('Failed to track traffic', err);
      }
    };

    track();
  }, [contentType, categorySlug]);
};

export const getSubdomain = () => {
  if (typeof window === 'undefined') return null;
  const hostname = window.location.hostname;
  const parts = hostname.split('.');
  if (parts.length >= 3) {
    return parts[0];
  }
  return null;
};

export const getDomainModule = () => {
  const subdomain = getSubdomain();
  if (subdomain === 'exams') return 'exams';
  if (subdomain === 'blog') return 'blog';
  if (subdomain === 'scholarships') return 'scholarships';
  return 'main';
};
