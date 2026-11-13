"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, GraduationCap, X } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  PROFILE_SETUP_NUDGE_KEY,
  PROFILE_SETUP_NUDGE_DISMISSED_KEY,
  dismissProfileSetup,
  shouldShowProfileSetup,
} from "@shared/lib/profileNudge";

/**
 * One-time welcome banner shown after a new user signs up but hasn't set a
 * department/university yet. Links straight to /student/profile.
 *
 * "Later" snoozes the nudge for 3 days (persisted in localStorage) instead of
 * hiding it forever — a gentle reminder appears in a future session.
 * Disappears automatically once the student completes their profile.
 */
export default function ProfileSetupBanner() {
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);

  const userId = user?.id;
  const hasDepartment = Boolean(user?.department_id);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Microtask deferral keeps setState out of the synchronous effect path.
      await Promise.resolve();
      if (cancelled) return;

      // Student completed their profile (or isn't a student) — nothing to nudge.
      if (!userId || hasDepartment) {
        if (typeof window !== "undefined" && hasDepartment) {
          try {
            window.localStorage.removeItem(PROFILE_SETUP_NUDGE_KEY);
            window.localStorage.removeItem(PROFILE_SETUP_NUDGE_DISMISSED_KEY);
          } catch {
            /* ignore */
          }
        }
        setVisible(false);
        return;
      }

      setVisible(shouldShowProfileSetup());
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, hasDepartment]);

  if (!visible) return null;

  const handleLater = () => {
    dismissProfileSetup();
    setVisible(false);
  };

  return (
    <div
      role="status"
      className="w-full bg-gradient-to-r from-[#594fb6] to-[#4a409d] text-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-yellow-300" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-snug">
              Welcome! Make your experience personal
            </p>
            <p className="text-xs text-white/75 leading-snug truncate sm:whitespace-normal">
              Set your department &amp; university to get notes, exams and study
              plans matched to you.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/student/profile?focus=academic"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#594fb6] text-xs font-bold hover:bg-yellow-50 transition-colors shadow-sm"
          >
            Set up profile <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            onClick={handleLater}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" /> Later
          </button>
        </div>
      </div>
    </div>
  );
}
