"use client";

import { useEffect, useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import { X, Sparkles, Clock, ChevronRight } from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import type { Ad } from '@shared/lib/apiTypes';

interface SmartAdPopupProps {
  /** Trigger condition - when to show the popup */
  trigger: 'dashboard-login' | 'exam-complete' | 'quiz-submit' | 'study-complete' | 'return-after-absence' | 'manual';
  /** Student department for contextual targeting */
  departmentId?: number | string;
  /** Student exam category */
  examCategory?: string;
  /** Callback when popup is shown (for analytics) */
  onShow?: (ad: Ad) => void;
  /** Callback when ad is clicked */
  onClick?: (ad: Ad) => void;
}

const BLOCKED_PATHS = [
  '/student/exam/',
  '/student/study/',
  '/student/quiz/',
  '/student/ai-tutor',
  '/student/plan/',
  '/student/pdf/',
];

function isBlockedPath(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname;
  return BLOCKED_PATHS.some(blocked => path.startsWith(blocked));
}

function getTriggerStorageKey(trigger: string): string {
  return `smart_ad_${trigger}_last_shown`;
}

function shouldShowForTrigger(trigger: string, cooldownMs: number): boolean {
  if (typeof window === 'undefined') return false;
  const key = getTriggerStorageKey(trigger);
  const lastShown = localStorage.getItem(key);
  if (!lastShown) return true;
  const lastShownTime = parseInt(lastShown, 10);
  return Date.now() - lastShownTime > cooldownMs;
}

function markTriggerShown(trigger: string): void {
  if (typeof window === 'undefined') return;
  const key = getTriggerStorageKey(trigger);
  localStorage.setItem(key, String(Date.now()));
}

export default function SmartAdPopup({
  trigger,
  departmentId,
  examCategory,
  onShow,
  onClick,
}: SmartAdPopupProps) {
  const [ad, setAd] = useState<Ad | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [canShow, setCanShow] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Determine cooldown based on trigger
  useEffect(() => {
    if (isPremium) return;

    const cooldowns: Record<string, number> = {
      'dashboard-login': 3600000,       // 1 hour
      'exam-complete': 1800000,          // 30 min
      'quiz-submit': 1800000,            // 30 min
      'study-complete': 3600000,         // 1 hour
      'return-after-absence': 7200000,   // 2 hours
      'manual': 0,
    };

    const cooldown = cooldowns[trigger] || 3600000;

    if (trigger === 'return-after-absence') {
      const lastVisit = localStorage.getItem('last_visit_time');
      if (lastVisit) {
        const timeSince = Date.now() - parseInt(lastVisit, 10);
        if (timeSince > 3600000) {
          setCanShow(true);
        }
      }
    } else if (shouldShowForTrigger(trigger, cooldown)) {
      setCanShow(true);
    }
  }, [trigger, isPremium]);

  // Fetch ads when canShow
  useEffect(() => {
    if (!canShow || isPremium) return;

    adsAPI.getActiveAds('content').then((res) => {
      if (!res.data || res.data.length === 0) return;

      const now = new Date();
      const validAds = (res.data as Ad[]).filter((a) => {
        if (a.ad_type === 'popup') return false;
        try {
          const start = new Date(a.start_date);
          const exp = new Date(a.expiration_date);
          return now >= start && now <= exp;
        } catch {
          return true;
        }
      });

      if (validAds.length === 0) return;

      // Contextual targeting: prefer ads matching department/category
      let selected = validAds[0];
      if (departmentId) {
        const deptMatch = validAds.find(a => a.department_id && String(a.department_id) === String(departmentId));
        if (deptMatch) selected = deptMatch;
      }
      if (examCategory) {
        const catMatch = validAds.find(a =>
          a.category && examCategory.toLowerCase().includes(a.category.toLowerCase())
        );
        if (catMatch) selected = catMatch;
      }

      setAd(selected);
      timerRef.current = setTimeout(() => {
        setIsVisible(true);
        markTriggerShown(trigger);
        onShow?.(selected);
      }, trigger === 'dashboard-login' ? 2000 : 500);
    });

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [canShow, isPremium, trigger, departmentId, examCategory, onShow]);

  // Record visit time
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('last_visit_time', String(Date.now()));
    }
  }, []);

  if (isPremium || dismissed || !isVisible || !ad) return null;

  const mediaUrl = ad.media?.[0]?.url || ad.media_url;
  const isVideo = ad.ad_type === 'video' && mediaUrl;

  const handleClose = () => {
    setIsVisible(false);
    setDismissed(true);
  };

  const handleClick = () => {
    onClick?.(ad);
    adsAPI.trackClick(ad.id).catch(() => {});
    if (ad.click_url) {
      if (ad.is_external_link) {
        window.open(ad.click_url, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = ad.click_url;
      }
    }
    handleClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-[fadeIn_0.3s_ease-out]">
      <div className="relative max-w-lg w-full bg-white rounded-3xl shadow-2xl overflow-hidden animate-[scaleIn_0.3s_ease-out]">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-20 w-9 h-9 bg-black/30 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center transition-all hover:scale-105"
          aria-label="Close"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        <div className="relative">
          {isVideo ? (
            <div className="relative h-56 sm:h-64 bg-gray-900">
              <video src={mediaUrl} autoPlay muted loop playsInline className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            </div>
          ) : mediaUrl ? (
            <div className="relative h-56 sm:h-64 bg-gray-100">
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

          <div className="flex gap-3 mt-6">
            {ad.click_url && (
              <button
                onClick={handleClick}
                className="flex-1 py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {ad.cta_text || 'Learn More'}
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleClose}
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-colors"
            >
              {ad.click_url ? 'Maybe Later' : 'Continue to Site'}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
