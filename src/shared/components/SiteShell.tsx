"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

import { AuthProvider, useAuth } from "../contexts/AuthContext";
import Footer from "./Footer";
import Navbar from "./Navbar";
import { usePaymentPopup } from "../hooks/usePaymentPopup";

const AdPopup = dynamic(() => import("./AdPopup"), { ssr: false, loading: () => null });
const PaymentPlanPopup = dynamic(() => import("./PaymentPlanPopup"), { ssr: false, loading: () => null });

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoggedIn, user } = useAuth();
  const { showPopup, dismissPopup } = usePaymentPopup();

  const isStudentRoute = pathname.startsWith("/student");
  const userRole = user?.role as "student" | "admin" | "encoder" | undefined;
  const showMarketingChrome = !isStudentRoute;

  return (
    <>
      {showMarketingChrome && (
        <Navbar isLoggedIn={isLoggedIn} userRole={userRole} />
      )}
      <div className={showMarketingChrome ? "pt-16" : ""}>
        <div className="grow">{children}</div>
        {showMarketingChrome && <Footer />}
      </div>
      {showMarketingChrome && <AdPopup />}
      {showPopup && <PaymentPlanPopup onClose={dismissPopup} />}
    </>
  );
}

export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ShellInner>{children}</ShellInner>
    </AuthProvider>
  );
}
