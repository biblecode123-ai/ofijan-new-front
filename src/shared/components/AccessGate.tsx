"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Crown, GraduationCap, Lock, X } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import {
  evaluateAccess,
  isProfileDenial,
  denialFromErrorCode,
  premiumUnavailableMessage,
  type AccessContent,
  type AccessDenial,
} from "../lib/accessRules";
import { usePremiumAvailability } from "../hooks/usePremiumAvailability";

/**
 * Modal gate that enforces the access rules and explains WHY content is
 * locked. Mount once in SiteShell; call `guard()` before opening exams,
 * short notes or the Premium upgrade flow:
 *
 *   const { guard } = useAccessGate();
 *   if (!guard({ departmentId: exam.departmentId, requiresPremium, kind: "exam" })) return;
 *
 * `guard()` returns true when every condition passes (profile → department →
 * ownership → premium) and otherwise opens the matching dialog. Backend 403
 * `error_code`s map to the same dialogs through `openFromError()`.
 */

type DialogState = { denial: AccessDenial; content: AccessContent } | null;

interface AccessGateValue {
  /** Returns true when access is granted; otherwise opens the dialog. */
  guard: (content?: AccessContent) => boolean;
  /** Open the dialog for an externally detected denial (backend 403). */
  open: (denial: AccessDenial, content?: AccessContent) => void;
  /** Map a backend error_code (DEPARTMENT_REQUIRED, …) to its dialog. */
  openFromError: (code: string | null | undefined, content?: AccessContent) => boolean;
}

const AccessGateContext = createContext<AccessGateValue | null>(null);

const AUTO_PROFILE_POPUP_KEY = "ofijan_profile_popup_session";

export function AccessGateProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();
  const [dialog, setDialog] = useState<DialogState>(null);
  // Department Premium eligibility (server-computed) — keeps the upgrade CTA
  // off every locked-premium dialog while the dept is below the threshold.
  const { availability: premiumAvailability, ineligible: premiumIneligible } =
    usePremiumAvailability();

  const open = useCallback((denial: AccessDenial, content: AccessContent = {}) => {
    setDialog({ denial, content });
  }, []);

  const guard = useCallback(
    (content: AccessContent = {}) => {
      const res = evaluateAccess(user, {
        ...content,
        // Prefer an explicit value; otherwise use the fetched eligibility.
        premiumAvailability: content.premiumAvailability ?? premiumAvailability,
      });
      if (res.allowed) return true;
      if (res.denial) setDialog({ denial: res.denial, content });
      return false;
    },
    [user, premiumAvailability],
  );

  const openFromError = useCallback(
    (code: string | null | undefined, content: AccessContent = {}) => {
      const denial = denialFromErrorCode(code);
      if (!denial) return false;
      setDialog({ denial, content });
      return true;
    },
    [],
  );

  // §1 — profile popup: a logged-in student with an incomplete profile sees
  // the completion popup once per session; blocked actions always re-show it.
  useEffect(() => {
    if (!isLoggedIn || !user) return;
    const res = evaluateAccess(user, {});
    if (!isProfileDenial(res.denial)) return;
    try {
      if (window.sessionStorage.getItem(AUTO_PROFILE_POPUP_KEY)) return;
      window.sessionStorage.setItem(AUTO_PROFILE_POPUP_KEY, "1");
    } catch {
      /* storage unavailable — still show the popup */
    }
    setDialog((current) => current ?? { denial: res.denial as AccessDenial, content: {} });
  }, [isLoggedIn, user]);

  const close = () => setDialog(null);

  const goProfile = () => {
    setDialog(null);
    router.push("/student/profile?focus=academic");
  };

  const goPremium = () => {
    setDialog(null);
    router.push("/student/premium");
  };

  let title = "Locked";
  let icon: React.ReactNode = <Lock className="w-6 h-6" />;
  let primary: { label: string; onClick: () => void } | null = null;
  let body = "";

  if (dialog?.denial === "PROFILE_INCOMPLETE") {
    title = "Complete your profile";
    icon = <GraduationCap className="w-6 h-6" />;
    body = "Complete your profile to continue.";
    primary = { label: "Complete profile", onClick: goProfile };
  } else if (dialog?.denial === "DEPARTMENT_REQUIRED") {
    title = "Select your department";
    icon = <GraduationCap className="w-6 h-6" />;
    body = "Select your department to continue — it decides which exams, notes and study plans you can access.";
    primary = { label: "Choose department", onClick: goProfile };
  } else if (
    dialog?.denial === "WRONG_DEPARTMENT" ||
    dialog?.denial === "DEPARTMENT_ACCESS_DENIED"
  ) {
    title = "Another department's content";
    icon = <Lock className="w-6 h-6" />;
    body =
      dialog.content.kind === "short_note"
        ? "This short note is for another department."
        : dialog.content.kind === "exam"
          ? "This exam is for another department."
          : "This content is for another department.";
  } else if (dialog?.denial === "PREMIUM_NOT_AVAILABLE") {
    title = "Premium is not available yet";
    icon = <Crown className="w-6 h-6" />;
    body =
      dialog.content.premiumAvailability?.message ||
      premiumAvailability?.message ||
      premiumUnavailableMessage(
        dialog.content.premiumAvailability?.min_questions ??
          premiumAvailability?.min_questions,
      );
    primary = null;
  } else if (
    dialog?.denial === "PREMIUM_REQUIRED" ||
    dialog?.denial === "PREMIUM_SUBSCRIPTION_REQUIRED"
  ) {
    if (premiumIneligible) {
      // Never sell an upgrade the backend would reject — explain instead.
      title = "Premium is not available yet";
      icon = <Crown className="w-6 h-6" />;
      body =
        premiumAvailability?.message ||
        premiumUnavailableMessage(premiumAvailability?.min_questions);
      primary = null;
    } else {
      title = "Premium Exam";
      icon = <Crown className="w-6 h-6" />;
      body = "Premium Exam — Upgrade to Premium to access.";
      primary = { label: "Upgrade to Premium", onClick: goPremium };
    }
  } else if (dialog?.denial === "PREMIUM_PAYMENT_PENDING") {
    title = "Payment pending";
    icon = <Crown className="w-6 h-6" />;
    body = "Your subscription payment is awaiting verification.";
    primary = null;
  } else if (dialog?.denial === "PREMIUM_SUBSCRIPTION_EXPIRED") {
    title = "Subscription expired";
    icon = <Crown className="w-6 h-6" />;
    body = "Your Premium subscription has expired. Please renew to continue.";
    primary = { label: "Renew Premium", onClick: goPremium };
  }

  return (
    <AccessGateContext.Provider value={{ guard, open, openFromError }}>
      {children}
      {dialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 px-4"
          onClick={close}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {icon}
                </span>
                <h2 className="text-lg font-bold text-ink">{title}</h2>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="rounded-lg p-1.5 text-ink-soft hover:bg-mist hover:text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-soft">{body}</p>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={close}
                className="rounded-xl border border-line px-5 py-2.5 text-sm font-semibold text-ink hover:bg-mist"
              >
                {primary ? "Later" : "Got it"}
              </button>
              {primary && (
                <button
                  type="button"
                  onClick={primary.onClick}
                  className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/25 hover:bg-primary-dark"
                >
                  {primary.label}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AccessGateContext.Provider>
  );
}

/**
 * Lenient hook: pages inside the provider get the dialog-backed gate; any
 * stray call site outside it still evaluates the rules without crashing.
 */
export function useAccessGate(): AccessGateValue {
  const ctx = useContext(AccessGateContext);
  const { user } = useAuth();
  const fallback: AccessGateValue = {
    guard: (content: AccessContent = {}) => evaluateAccess(user, content).allowed,
    open: () => {},
    openFromError: () => false,
  };
  return ctx ?? fallback;
}
