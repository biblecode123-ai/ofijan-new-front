"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { paymentApi } from "../lib/apiClient";
import { Plan } from "../lib/apiTypes";

export interface PremiumOpportunityPrice {
  plan_id: number | string;
  name: string;
  amount: number;
  currency: string;
  duration_days: number;
}

export interface PremiumOpportunityPayment {
  status: string | null;
  pending: boolean;
  rejected: boolean;
  expired: boolean;
  last_payment_at: string | null;
}

export interface PremiumOpportunityData {
  department: { id: number | string; name: string } | null;
  has_department: boolean;
  premium_active: boolean;
  is_tutorial?: boolean;
  premium_available: boolean;
  eligibility_message: string | null;
  available_questions?: number;
  min_questions?: number;
  exams_count: number;
  total_questions: number;
  preview_per_exam: number;
  preview_questions: number;
  additional_questions: number;
  price: PremiumOpportunityPrice | null;
  plans?: Plan[];
  payment: PremiumOpportunityPayment;
}

export interface UsePremiumOpportunityResult {
  opportunity: PremiumOpportunityData | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  retry: () => Promise<void>;
}

export function usePremiumOpportunity(): UsePremiumOpportunityResult {
  const { isLoggedIn, user, refreshUser } = useAuth();
  const [opportunity, setOpportunity] = useState<PremiumOpportunityData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchOpportunity = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (!isLoggedIn) {
        setOpportunity(null);
        return;
      }

      // Authenticated student: backend calculates personalized opportunity
      const oppData = await paymentApi.getPremiumOpportunity();
      setOpportunity(oppData);
    } catch (err: any) {
      setError(err instanceof Error ? err : new Error(String(err?.message || err)));
      setOpportunity(null);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, user?.id, user?.department_id, user?.is_premium, user?.is_tutorial]);

  useEffect(() => {
    fetchOpportunity();
  }, [fetchOpportunity]);

  // Window focus listener: automatically refresh subscription status when returning to tab
  useEffect(() => {
    const handleFocus = () => {
      fetchOpportunity();
      if (isLoggedIn) {
        refreshUser();
      }
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchOpportunity, isLoggedIn, refreshUser]);

  return {
    opportunity,
    loading,
    error,
    refresh: fetchOpportunity,
    retry: fetchOpportunity,
  };
}
