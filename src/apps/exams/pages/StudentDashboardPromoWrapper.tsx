"use client";

import { ReactNode, useState, useEffect } from 'react';
import PremiumPromoModal from '@shared/components/PremiumPromoModal';
import { usePremiumPromo } from '@shared/hooks/usePremiumPromo';

interface StudentDashboardPromoWrapperProps {
  children: ReactNode;
}

export default function StudentDashboardPromoWrapper({ children }: StudentDashboardPromoWrapperProps) {
  const { showPromo, dismissPromo } = usePremiumPromo();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Don't render the modal until after client-side hydration
  if (!isMounted) {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      {showPromo && <PremiumPromoModal onClose={dismissPromo} />}
    </>
  );
}
