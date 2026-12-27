"use client";

import { ReactNode } from 'react';
import Link from 'next/link';
import { Crown, X } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import Footer from '@shared/components/Footer';
import Navbar from '@shared/components/Navbar';
import { useAuth } from '@shared/contexts/AuthContext';
import { usePremiumAvailability } from '@shared/hooks/usePremiumAvailability';
import AppDownloadPromo from '@apps/home/components/AppDownloadPromo';

interface StudentLayoutProps {
  children: ReactNode;
}

/** Session-only memory of "close the upgrade bar" (it returns next visit). */
const PREMIUM_BAR_DISMISSED_KEY = 'ofijan_premium_bar_dismissed';
const PREMIUM_BAR_DISMISSED_EVENT = 'ofijan:premium-bar-dismissed';

function subscribePremiumBarDismissed(onChange: () => void) {
  window.addEventListener(PREMIUM_BAR_DISMISSED_EVENT, onChange);
  return () => window.removeEventListener(PREMIUM_BAR_DISMISSED_EVENT, onChange);
}
function readPremiumBarDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(PREMIUM_BAR_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export default function StudentLayout({ children }: StudentLayoutProps) {
  const { user, isLoggedIn } = useAuth();
  const [dismissBanner, setDismissBanner] = useState(false);
  const pathname = usePathname();
  // Exam pages run in a focused chrome-less mode — no top navbar.
  const hideNavbar = pathname === '/student/exam' || pathname?.startsWith('/student/exam/') || false;
  // Active exam sessions stay distraction-free and omit the site footer.
  const hideFooter = pathname === '/student/exam' || pathname?.startsWith('/student/exam/') || false;
  // StudentLayout is used only by /student routes. SiteShell intentionally
  // suppresses its marketing chrome there, so this component must always own
  // the student Navbar and Footer (except focused exam sessions).
  const ownChrome = true;
  const showNavbar = ownChrome && !hideNavbar;
  const isPremium = user?.is_premium || false;
  // Promote the Android app on high-value student destinations without
  // repeating the large homepage banner across every student screen.
  const showAppDownloadPromo =
    isLoggedIn &&
    (pathname === '/student/exam' ||
      pathname === '/student/premium' ||
      pathname?.startsWith('/student/premium/status') ||
      pathname === '/student/performance' ||
      pathname?.startsWith('/student/study-plan') ||
      pathname?.startsWith('/student/blueprint'));
  // Hide the site-wide upgrade promo while the student's department has not
  // reached the Premium question threshold (backend-enforced anyway).
  const { ineligible: premiumIneligible } = usePremiumAvailability();

  // Remember a dismissal for the rest of this browser session, so the bar no
  // longer comes back on every page. The server snapshot is "not dismissed"
  // (sessionStorage only exists in the browser).
  const dismissedThisSession = useSyncExternalStore(
    subscribePremiumBarDismissed,
    readPremiumBarDismissed,
    () => false,
  );
  const handleDismissBanner = () => {
    setDismissBanner(true);
    try {
      window.sessionStorage.setItem(PREMIUM_BAR_DISMISSED_KEY, '1');
    } catch {
      /* storage unavailable — the bar stays hidden for this page only */
    }
    window.dispatchEvent(new Event(PREMIUM_BAR_DISMISSED_EVENT));
  };

  // Not on the upgrade page itself: the bar only links there (that page had
  // no StudentLayout, so it never showed the bar before either).
  const onUpgradePage = pathname === '/student/premium';
  const showPremiumBar =
    isLoggedIn && !isPremium && !dismissBanner && !dismissedThisSession && !premiumIneligible && !onUpgradePage;
  const premiumBarRef = useRef<HTMLElement | null>(null);

  // The bar is position:fixed, so reserve its height at the bottom of the
  // page: the last content (and the footer) can always be scrolled into view
  // above it. Measured, because the bar grows when its text wraps on phones.
  useEffect(() => {
    if (!showPremiumBar) return;
    const bar = premiumBarRef.current;
    if (!bar) return;
    const body = document.body;
    const previous = body.style.paddingBottom;
    const apply = () => {
      body.style.paddingBottom = `${Math.ceil(bar.getBoundingClientRect().height)}px`;
    };
    apply();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
    observer?.observe(bar);
    return () => {
      observer?.disconnect();
      body.style.paddingBottom = previous;
    };
  }, [showPremiumBar]);

  return (
    <div className="min-h-screen bg-mist flex flex-col">
      {showNavbar && <Navbar isLoggedIn={isLoggedIn} userRole={user?.role as 'student' | 'admin' | 'encoder'} />}

      <main className={showNavbar ? 'flex-1 pt-16' : 'flex-1'}>
        {children}
        {showAppDownloadPromo && (
          <AppDownloadPromo variant="compact" audience="all" />
        )}
      </main>

      {/* Premium CTA Banner - shown on all pages for non-premium students
          (hidden when Premium is not available for their department yet) */}
      {showPremiumBar && (
        <aside
          ref={premiumBarRef}
          aria-label="Upgrade to Premium"
          className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-r from-primary to-primary-dark shadow-2xl"
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Crown className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <div>
                <p className="text-white font-bold text-sm">Upgrade to Premium</p>
                <p className="text-white/90 text-xs">Unlock unlimited exams & features</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/student/premium"
                className="px-5 py-2 bg-white text-primary font-bold rounded-lg text-sm hover:bg-gray-100 transition"
              >
                Upgrade Now
              </Link>
              <button
                type="button"
                onClick={handleDismissBanner}
                aria-label="Hide the Premium upgrade bar"
                className="p-1.5 hover:bg-white/10 rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-4 h-4 text-white/90" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {ownChrome && !hideFooter && <Footer />}
    </div>
  );
}
