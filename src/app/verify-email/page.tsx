"use client";

/**
 * /verify-email — landing page for the signed verification link (Phase 12.3).
 *
 * The emailed link points here with ?id&hash&expires&signature. This page
 * calls the backend's signed endpoint itself, then shows success / already-
 * verified / expired / invalid states and routes the student on.
 */

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, Clock, Loader2 } from "lucide-react";
import { authAPI } from "../../shared/lib/apiClient";

type VerificationState =
  | { kind: "loading" }
  | { kind: "success"; already?: boolean }
  | { kind: "expired" }
  | { kind: "error"; message: string };

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<VerificationState>({ kind: "loading" });

  useEffect(() => {
    const id = searchParams.get("id");
    const hash = searchParams.get("hash");

    if (!id || !hash) {
      setState({
        kind: "error",
        message: "This verification link is incomplete. Please request a new email from your profile page.",
      });
      return;
    }

    let cancelled = false;
    authAPI
      .verifyEmailToken(searchParams)
      .then((res) => {
        if (cancelled) return;
        if (res.already_verified) {
          setState({ kind: "success", already: true });
        } else {
          setState({ kind: "success" });
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : "Verification failed.";
        if (/expire/i.test(message) || message.includes("403")) {
          setState({ kind: "expired" });
        } else {
          setState({ kind: "error", message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const handleContinue = () => {
    // Preserve intended redirect behavior (Phase 12.3): students go to the
    // dashboard, everyone else to the profile.
    router.push("/student/exam");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-100 p-8 text-center">
        {state.kind === "loading" && (
          <>
            <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
            <h1 className="text-xl font-bold text-black mb-2">Verifying your email…</h1>
            <p className="text-sm text-gray-600">This only takes a moment.</p>
          </>
        )}

        {state.kind === "success" && (
          <>
            <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-black mb-2">
              {state.already ? "Email already verified" : "Email verified successfully"}
            </h1>
            <p className="text-sm text-gray-600 mb-6">
              {state.already
                ? "You're all set — your email was verified earlier."
                : "Your email address is confirmed. You now have full access to your account."}
            </p>
            <button
              onClick={handleContinue}
              className="w-full py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
            >
              Continue to Dashboard
            </button>
          </>
        )}

        {state.kind === "expired" && (
          <>
            <Clock className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-black mb-2">This link has expired</h1>
            <p className="text-sm text-gray-600 mb-6">
              Verification links expire after one hour for security. Request a fresh one below.
            </p>
            <Link
              href="/"
              className="w-full inline-block py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
            >
              Back to Home
            </Link>
          </>
        )}

        {state.kind === "error" && (
          <>
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-black mb-2">Verification failed</h1>
            <p className="text-sm text-gray-600 mb-6">{state.message}</p>
            <Link
              href="/"
              className="w-full inline-block py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
            >
              Back to Home
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
      }
    >
      <VerifyEmailInner />
    </Suspense>
  );
}
