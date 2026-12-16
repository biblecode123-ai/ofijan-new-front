"use client";

import { ReactNode } from 'react';
import Link from 'next/link';
import { Crown, X } from 'lucide-react';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Footer from '@shared/components/Footer';
import Navbar from '@shared/components/Navbar';
import { shellProvidesChrome } from '@shared/lib/shellChrome';
import { useAuth } from '@shared/contexts/AuthContext';
import { usePremiumAvailability } from '@shared/hooks/usePremiumAvailability';

interface StudentLayoutProps {
  children: ReactNode;
}

export default function StudentLayout({ children }: StudentLayoutProps) {
  const { user, isLoggedIn } = useAuth();
  const [dismissBanner, setDismissBanner] = useState(false);
  const pathname = usePathname();
  // Exam pages run in a focused chrome-less mode — no top navbar.
  const hideNavbar = pathname === '/student/exam' || pathname?.startsWith('/student/exam/') || false;
  // Outside /student the site shell already draws the Navbar and Footer.
  const ownChrome = !shellProvidesChrome(pathname);
  const showNavbar = ownChrome && !hideNavbar;
  const isPremium = user?.is_premium || false;
  // Hide the site-wide upgrade promo while the student's department has not
  // reached the Premium question threshold (backend-enforced anyway).
  const { ineligible: premiumIneligible } = usePremiumAvailability();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {showNavbar && <Navbar isLoggedIn={isLoggedIn} userRole={user?.role as 'student' | 'admin' | 'encoder'} />}

      <main className={showNavbar ? 'flex-1 pt-16' : 'flex-1'}>
        {children}
      </main>

      {/* Premium CTA Banner - shown on all pages for non-premium students
          (hidden when Premium is not available for their department yet) */}
      {isLoggedIn && !isPremium && !dismissBanner && !premiumIneligible && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-r from-primary to-primary-dark shadow-2xl">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Crown className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-bold text-sm">Upgrade to Premium</p>
                <p className="text-white/70 text-xs">Unlock unlimited exams & features</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/student/premium"
                className="px-5 py-2 bg-white text-primary font-bold rounded-lg text-sm hover:bg-gray-100 transition"
              >
                Upgrade Now
              </Link>
              <button onClick={() => setDismissBanner(true)} className="p-1.5 hover:bg-white/10 rounded-lg transition">
                <X className="w-4 h-4 text-white/70" />
              </button>
            </div>
          </div>
        </div>
      )}

      {ownChrome && <Footer />}
    </div>
  );
}
