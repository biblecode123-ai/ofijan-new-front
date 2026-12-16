"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { AccessGateProvider } from "./AccessGate";
import Footer from "./Footer";
import Navbar from "./Navbar";
import ProfileSetupBanner from "./ProfileSetupBanner";
import PasswordNudgeBanner from "./auth/PasswordNudgeBanner";
import RealExamPopup from "./RealExamPopup";
import { usePaymentPopup } from "../hooks/usePaymentPopup";
import { usePremiumAvailability } from "../hooks/usePremiumAvailability";
import { shouldShowProfileSetup } from "../lib/profileNudge";
import { shellProvidesChrome } from "../lib/shellChrome";
import { useNewExamNotifier } from "../hooks/useNewExamNotifier";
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

  const isStudentRoute = !shellProvidesChrome(pathname);
  const userRole = user?.role as "student" | "admin" | "encoder" | undefined;
  const showMarketingChrome = !isStudentRoute;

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
      <Toaster richColors position="top-right" />
      {showMarketingChrome && (
        <Navbar isLoggedIn={isLoggedIn} userRole={userRole} />
      )}
      {showMarketingChrome && <ProfileSetupBanner />}
      {isLoggedIn && <PasswordNudgeBanner />}
      {isLoggedIn && <RealExamPopup />}
      {showMarketingChrome && <AdBanner position="top" />}
      <div className={showMarketingChrome ? "pt-16" : ""}>
        <div className="grow">{children}</div>
        {showMarketingChrome && <Footer />}
      </div>
      {showMarketingChrome && <AdPopup />}
      {showMarketingChrome && <AdFooterBar />}
      {isLoggedIn && !isStudentRoute && <FloatingOpportunity />}
      {showPopup && !premiumIneligible && <PaymentPlanPopup onClose={dismissPopup} />}
      <TestimonialPopup />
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
