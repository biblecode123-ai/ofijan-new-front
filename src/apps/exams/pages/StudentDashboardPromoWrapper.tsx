"use client";

import { ReactNode } from 'react';
import PremiumPromoModal from '@shared/components/PremiumPromoModal';
import { usePremiumPromo } from '@shared/hooks/usePremiumPromo';

interface StudentDashboardPromoWrapperProps {
  children: ReactNode;
}

export default function StudentDashboardPromoWrapper({ children }: StudentDashboardPromoWrapperProps) {
  const { showPromo, dismissPromo } = usePremiumPromo();

  return (
    <>
      {children}
      {showPromo && <PremiumPromoModal onClose={dismissPromo} />}
    </>
  );
}
