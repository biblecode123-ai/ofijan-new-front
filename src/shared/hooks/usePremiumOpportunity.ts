"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { paymentApi } from "../lib/apiClient";
import { isPaidPlan } from "../lib/plans";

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
  exams_count: number;
  total_questions: number;
  preview_per_exam: number;
  preview_questions: number;
  additional_questions: number;
  price: PremiumOpportunityPrice | null;
  payment: PremiumOpportunityPayment;
}

interface UsePremiumOpportunityResult {
  opportunity: PremiumOpportunityData | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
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
      let oppData: PremiumOpportunityData | null = null;

      if (isLoggedIn) {
        // Authenticated student: backend calculates personalized opportunity
        try {
          const res = await paymentApi.getPremiumOpportunity();
          oppData = (res?.data ?? res) as PremiumOpportunityData;
        } catch {
          // If opportunity endpoint is unavailable, construct fallback from user profile
          oppData = {
            department:
              user?.department?.id && user?.department?.name
                ? { id: user.department.id, name: user.department.name }
                : null,
            has_department: Boolean(user?.department),
            premium_active: Boolean(user?.is_premium),
            premium_available: true,
            eligibility_message: null,
            exams_count: 0,
            total_questions: 0,
            preview_per_exam: 5,
            preview_questions: 0,
            additional_questions: 0,
            price: null,
            payment: {
              status: null,
              pending: false,
              rejected: false,
              expired: false,
              last_payment_at: null,
            },
          };
        }
      }

      // Load active plan price so pricing is never hardcoded and reflects backend plans
      let planPrice: PremiumOpportunityPrice = {
        plan_id: 2,
        name: "Premium",
        amount: 500,
        currency: "ETB",
        duration_days: 365,
      };

      try {
        const plansRes = await paymentApi.getPlans();
        const paidPlans = (plansRes.plans || []).filter(isPaidPlan);
        const premiumPlan =
          paidPlans.find((p: any) =>
            p.name?.toLowerCase().includes("premium")
          ) || paidPlans[0];

        if (premiumPlan) {
          planPrice = {
            plan_id: premiumPlan.id,
            name: premiumPlan.name,
            amount: Number(premiumPlan.price) || 500,
            currency: "ETB",
            duration_days: premiumPlan.duration_days || 365,
          };
        }
      } catch {
        // Silently ignore plan fallback error
      }

      if (oppData) {
        if (!oppData.price) {
          oppData = {
            ...oppData,
            price: planPrice,
          };
        }
        setOpportunity(oppData);
      } else {
        setOpportunity({
          department: null,
          has_department: false,
          premium_active: false,
          premium_available: true,
          eligibility_message: null,
          exams_count: 0,
          total_questions: 0,
          preview_per_exam: 5,
          preview_questions: 0,
          additional_questions: 0,
          price: planPrice,
          payment: {
            status: null,
            pending: false,
            rejected: false,
            expired: false,
            last_payment_at: null,
          },
        });
      }
    } catch (err: any) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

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
  };
}

