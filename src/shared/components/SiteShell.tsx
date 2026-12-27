"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { AccessGateProvider } from "./AccessGate";
import Footer from "./Footer";
import MobileTabBar from "./MobileTabBar";
import Navbar from "./Navbar";
import ProfileSetupBanner from "./ProfileSetupBanner";
import ProfileCompletionBanner from "./ProfileCompletionBanner";
import PasswordNudgeBanner from "./auth/PasswordNudgeBanner";
import RealExamPopup from "./RealExamPopup";
import { usePaymentPopup } from "../hooks/usePaymentPopup";
import { usePremiumAvailability } from "../hooks/usePremiumAvailability";
import { shouldShowProfileSetup } from "../lib/profileNudge";
import { isAdFreeRoute, isCalmRoute } from "../lib/adPolicy";
import { shellProvidesChrome } from "../lib/shellChrome";
import { useNewExamNotifier } from "../hooks/useNewExamNotifier";
import { useAdFree } from "../hooks/useAdFree";
import AdSenseLoader from "./AdSenseLoader";
import { Toaster } from "sonner";

const AdPopup = dynamic(() => import("./AdPopup"), { ssr: false, loading: () => null });
const AdBanner = dynamic(() => import("./AdBanner"), { ssr: false, loading: () => null });
const PaymentPlanPopup = dynamic(
  () =>
    import("./PaymentPlanPopup").catch((err) => {
      if (typeof window !== "undefined") {
        console.warn("PaymentPlanPopup chunk failed to load:", err);
      }
      return () => null;
    }),
  { ssr: false, loading: () => null }
);
const AdFooterBar = dynamic(() => import("./AdFooterBar"), { ssr: false, loading: () => null });
const FloatingOpportunity = dynamic(() => import("./FloatingOpportunity"), { ssr: false, loading: () => null });
const TestimonialPopup = dynamic(() => import("./TestimonialPopup"), { ssr: false, loading: () => null });

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoggedIn, user } = useAuth();
  const { showPopup, dismissPopup } = usePaymentPopup();
  // Department Premium eligibility — never advertise a plan to a student whose
  // department is still below the question threshold (the backend rejects it).
  const { ineligible: premiumIneligible } = usePremiumAvailability();

  useNewExamNotifier();

  // Premium members, and everyone on exam, sign-in, payment and student
  // pages, get no ads and no auto-opening popups.
  const visitorAdFree = useAdFree();
  // The homepage and exit exam department pages stay quiet for everyone.
  const calm = isCalmRoute(pathname);
  const adFree = visitorAdFree || calm;

  const isStudentRoute = !shellProvidesChrome(pathname);
  const userRole = user?.role as "student" | "admin" | "encoder" | undefined;
  const showMarketingChrome = !isStudentRoute;
  // Not while a student is taking an exam, signing in or paying.
  const showTabBar = showMarketingChrome && !isAdFreeRoute(pathname);

  // Redirect to profile completion if needed
  useEffect(() => {
    const PUBLIC_PATHS = ['/login', '/register', '/onboarding/profile'];
    
    // Don't redirect on public paths or if already on onboarding page
    if (PUBLIC_PATHS.some(path => pathname.startsWith(path))) {
      return;
    }

    // Only redirect if logged in and profile setup is pending
    if (isLoggedIn && shouldShowProfileSetup()) {
      // Check if user already has required fields
      const hasProfile = user?.department_id || user?.university_id;
      
      if (!hasProfile) {
        router.replace('/onboarding/profile');
      }
    }
  }, [isLoggedIn, user, pathname, router]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10000] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#594fb6] focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
      >
        Skip to main content
      </a>
      <Toaster richColors position="top-right" />
      {showMarketingChrome && (
        <Navbar isLoggedIn={isLoggedIn} userRole={userRole} />
      )}
      {isLoggedIn && <RealExamPopup />}
      <div className={`flex min-h-screen flex-col ${showMarketingChrome ? "pt-16" : ""}`}>
        {/* Account banners sit inside the padded wrapper so the fixed navbar
            never covers them. */}
        {showMarketingChrome && <ProfileSetupBanner />}
        {isLoggedIn && <PasswordNudgeBanner />}
        {isLoggedIn && <ProfileCompletionBanner />}
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        {/* The site's own banner sits after the page content, above the
            footer, so it never pushes the page down. It takes no space until
            the backend returns an ad, then a fixed aspect-ratio box. */}
        {showMarketingChrome && !adFree && <AdBanner position="top" />}
        {showMarketingChrome && <Footer />}
      </div>
      {showTabBar && <MobileTabBar />}
      <AdSenseLoader />
      {showMarketingChrome && !adFree && <AdPopup />}
      {showMarketingChrome && !adFree && <AdFooterBar />}
      {isLoggedIn && !isStudentRoute && !adFree && <FloatingOpportunity />}
      {showPopup && !premiumIneligible && !adFree && <PaymentPlanPopup onClose={dismissPopup} />}
      {!calm && <TestimonialPopup />}
    </>
  );
}

export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AccessGateProvider>
        <ShellInner>{children}</ShellInner>
      </AccessGateProvider>
    </AuthProvider>
  );
}
