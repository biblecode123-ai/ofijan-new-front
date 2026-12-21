"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, UserRoundPen, X } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import { shouldShowProfileSetup } from "@shared/lib/profileNudge";
import {
  computeProfileCompletion,
  isProfileReminderRoute,
  joinLabels,
  profileReminderDismissedAt,
  shouldShowProfileReminder,
  snoozeProfileReminder,
  type ProfileCompletion,
} from "@shared/lib/profileCompletion";

/**
 * In-app "complete your profile" reminder for students whose profile is not
 * 100% complete (phone number, Telegram username, department, university…).
 *
 * - Shows how complete the profile is and names exactly what is missing.
 * - "Complete profile" deep-links to the right part of /student/profile.
 * - "Later" snoozes it for 3 days (per account, in localStorage).
 * - Disappears by itself once the profile is saved: the profile page calls
 *   refreshUser(), which updates the auth user this banner reads.
 *
 * Nothing is sent to the student by email, SMS or Telegram; this is only a
 * banner inside the site.
 */
export default function ProfileCompletionBanner() {
  const { user, isLoggedIn } = useAuth();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  const completion = computeProfileCompletion(user);
  const isStudent = (user?.role ?? "student") === "student";
  const userId = user?.id;
  const missingKey = completion.missing.map((m) => m.key).join(",");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Microtask deferral keeps setState out of the synchronous effect path.
      await Promise.resolve();
      if (cancelled) return;
      if (!isLoggedIn || !userId || !isStudent || !isProfileReminderRoute(pathname)) {
        setVisible(false);
        return;
      }
      // Brand-new accounts get the onboarding flow / welcome banner first.
      if (shouldShowProfileSetup() && completion.missing.some((m) => m.section === "academic")) {
        setVisible(false);
        return;
      }
      setVisible(
        shouldShowProfileReminder({
          completion,
          dismissedAt: profileReminderDismissedAt(userId),
          now: Date.now(),
        }),
      );
    })();
    return () => {
      cancelled = true;
    };
    // completion is derived from user; missingKey captures its identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, userId, isStudent, pathname, missingKey]);

  if (!visible || !userId) return null;

  const handleLater = () => {
    snoozeProfileReminder(userId);
    setVisible(false);
  };

  return <ProfileCompletionNotice completion={completion} onLater={handleLater} />;
}

/** Presentational part of the reminder (also used for previews). */
export function ProfileCompletionNotice({
  completion,
  onLater,
}: {
  completion: ProfileCompletion;
  onLater: () => void;
}) {
  const href = `/student/profile?focus=${completion.focus === "academic" ? "academic" : "contact"}`;
  const missingText = joinLabels(completion.missing);

  return (
    <div role="status" className="print:hidden border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ProgressRing percent={completion.percent} />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug text-ink">
              Your profile is {completion.percent}% complete
            </p>
            <p className="text-[13px] leading-snug text-ink-soft">
              Add your {missingText} to finish setting up your account.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 pl-[52px] sm:pl-0">
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-primary-dark"
          >
            <UserRoundPen className="h-4 w-4" aria-hidden="true" />
            Complete profile
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={onLater}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-ink"
            aria-label="Remind me later"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Later
          </button>
        </div>
      </div>
    </div>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - percent / 100);
  return (
    <div className="relative h-10 w-10 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 40 40" className="h-10 w-10 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="var(--gold)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tabular-nums text-ink">
        {percent}%
      </span>
    </div>
  );
}
