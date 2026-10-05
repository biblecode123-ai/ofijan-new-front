"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { AccessGateProvider } from "./AccessGate";
import Footer from "./Footer";
import Navbar from "./Navbar";
import ProfileSetupBanner from "./ProfileSetupBanner";
import PasswordNudgeBanner from "./auth/PasswordNudgeBanner";
import RealExamPopup from "./RealExamPopup";
import { usePaymentPopup } from "../hooks/usePaymentPopup";
import { usePremiumAvailability } from "../hooks/usePremiumAvailability";

const AdPopup = dynamic(() => import("./AdPopup"), { ssr: false, loading: () => null });
const AdBanner = dynamic(() => import("./AdBanner"), { ssr: false, loading: () => null });
const PaymentPlanPopup = dynamic(() => import("./PaymentPlanPopup"), { ssr: false, loading: () => null });
const AdFooterBar = dynamic(() => import("./AdFooterBar"), { ssr: false, loading: () => null });
const FloatingOpportunity = dynamic(() => import("./FloatingOpportunity"), { ssr: false, loading: () => null });

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoggedIn, user } = useAuth();
  const { showPopup, dismissPopup } = usePaymentPopup();
  // Department Premium eligibility — never advertise a plan to a student whose
  // department is still below the question threshold (the backend rejects it).
  const { ineligible: premiumIneligible } = usePremiumAvailability();

  const isStudentRoute = pathname.startsWith("/student");
  const userRole = user?.role as "student" | "admin" | "encoder" | undefined;
  const showMarketingChrome = !isStudentRoute;

  return (
    <>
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
