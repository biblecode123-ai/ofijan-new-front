"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@shared/components/Navbar";
import Footer from "@shared/components/Footer";
import { tutorialAPI, paymentAPI, type TutorialPackageInfo } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  GraduationCap,
  Check,
  X,
  Loader2,
  ShieldCheck,
  Clock,
  BookOpen,
  Upload,
  ArrowRight,
} from "lucide-react";

interface PaymentAccountInfo {
  id: number;
  bank_name?: string;
  name?: string;
  account_number?: string;
  account_name?: string;
}

/**
 * Tutorial Package page — a department-focused subscription plan.
 * Price and plan details always come from the backend (never hardcoded);
 * purchase delegates to the existing Ofijan payment flow.
 */
export default function TutorialPackagePage() {
  const { isLoggedIn } = useAuth();
  const router = useRouter();

  const [pkg, setPkg] = useState<TutorialPackageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [purchasing, setPurchasing] = useState(false);
  const [accounts, setAccounts] = useState<PaymentAccountInfo[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await tutorialAPI.getPackage();
      setPkg(data);
      if (data.state === "pending") {
        // Reuse the existing accounts + proof-upload flow.
        paymentAPI
          .getPaymentAccounts()
          .then((r) => {
            const list = (r as { accounts?: PaymentAccountInfo[] })?.accounts;
            setAccounts(Array.isArray(list) ? list : []);
          })
          .catch(() => {});
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load the Tutorial Package.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      let cancelled = false;
      (async () => {
        // Await first so the setLoading below isn't a direct effect-time call.
        await Promise.resolve();
        if (!cancelled) load();
      })();
      return () => {
        cancelled = true;
      };
    }
  }, [isLoggedIn, load]);

  const handlePurchase = async () => {
    setPurchasing(true);
    try {
      await tutorialAPI.purchase();
      await load(); // refresh state → pending (proof upload step)
    } catch (err) {
      const apiErr = err as { errors?: { missing?: string[] }; message?: string };
      const missing: string[] = apiErr?.errors?.missing ?? [];
      if (missing.length) {
        router.push("/student/profile?focus=academic");
        return;
      }
      alert(apiErr?.message || "Could not start the purchase. Please try again.");
    } finally {
      setPurchasing(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <GraduationCap className="h-14 w-14 mx-auto text-purple-500 mb-4" />
          <h1 className="text-3xl font-bold text-slate-900">Tutorial Package</h1>
          <p className="mt-3 text-slate-600">
            Log in to see your department-focused learning package and purchase it.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
          >
            Log in to continue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-24 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
        </div>
        <Footer />
      </div>
    );
  }

  if (loadError || !pkg) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <p className="text-slate-700">{loadError || "Tutorial Package is unavailable."}</p>
          <button onClick={load} className="mt-4 rounded-xl bg-purple-600 px-5 py-2.5 font-semibold text-white hover:bg-purple-700">
            Retry
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const { plan, eligibility, department, state, subscription, pending_payment: pending } = pkg;
  const priceFormatted = `${Number(plan.price).toLocaleString()} ${plan.currency}`;

  const RequirementRow = ({ ok, label }: { ok: boolean; label: string }) => (
    <li className="flex items-center gap-2 text-sm">
      {ok ? <Check className="h-4 w-4 text-green-600" /> : <X className="h-4 w-4 text-red-500" />}
      <span className={ok ? "text-slate-700" : "text-slate-900 font-medium"}>{label}</span>
    </li>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-purple-100 flex items-center justify-center">
            <GraduationCap className="h-9 w-9 text-purple-600" />
          </div>
          <h1 className="mt-4 text-3xl sm:text-4xl font-bold text-slate-900">{plan.name}</h1>
          <p className="mt-2 text-4xl font-extrabold text-purple-700">{priceFormatted}</p>
          <p className="mt-2 text-slate-600 max-w-xl mx-auto">{plan.description}</p>
        </div>

        {/* ── ACTIVE ─────────────────────────────────────────────── */}
        {state === "active" && subscription && (
          <div className="mt-10 rounded-2xl border border-green-200 bg-white shadow-sm p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-8 w-8 text-green-600" />
              <div>
                <h2 className="text-xl font-bold text-slate-900">Your Tutorial Package is Active</h2>
                <p className="text-sm text-slate-500">
                  {department ? `Department: ${department.name}` : "Department not set"}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
              <Clock className="h-4 w-4" />
              Expires: {subscription.end_date ? new Date(subscription.end_date).toLocaleDateString() : "—"}
            </div>
            <Link
              href="/tutorial"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
            >
              <BookOpen className="h-4 w-4" /> Continue Tutorial <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* ── PENDING PAYMENT ────────────────────────────────────── */}
        {state === "pending" && pending && (
          <div className="mt-10 rounded-2xl border border-amber-200 bg-white shadow-sm p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-amber-500" />
              <div>
                <h2 className="text-xl font-bold text-slate-900">Payment Pending Verification</h2>
                <p className="text-sm text-slate-500">
                  Amount: {Number(pending.amount).toLocaleString()} {plan.currency} · We&apos;ll notify you once it&apos;s verified.
                </p>
              </div>
            </div>
            {accounts.length > 0 && (
              <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700">
                <p className="font-medium mb-2">Pay to one of these accounts, then upload your proof:</p>
                <ul className="space-y-1">
                  {accounts.map((a) => (
                    <li key={a.id}>
                      <span className="font-medium">{a.bank_name || a.name}</span>
                      {a.account_number ? ` — ${a.account_number}` : ""}
                      {a.account_name ? ` (${a.account_name})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Link
              href={`/student/premium?step=upload&plan_id=${plan.id}`}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-semibold text-white hover:bg-amber-600"
            >
              <Upload className="h-4 w-4" /> Upload Payment Proof
            </Link>
            <p className="mt-3 text-xs text-slate-500">
              Tutorial access unlocks automatically once your payment is approved — no duplicate purchase needed.
            </p>
          </div>
        )}

        {/* ── NOT PURCHASED ──────────────────────────────────────── */}
        {state === "not_purchased" && (
          <div className="mt-10 rounded-2xl border border-purple-200 bg-white shadow-sm p-6 sm:p-8">
            {eligibility.eligible ? (
              <>
                <h2 className="text-lg font-semibold text-slate-900">Ready to purchase</h2>
                <ul className="mt-3 space-y-2">
                  <RequirementRow ok label="Phone number" />
                  <RequirementRow ok label={department ? `Department: ${department.name}` : "Department"} />
                </ul>
                <button
                  onClick={handlePurchase}
                  disabled={purchasing}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
                >
                  {purchasing ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4" />}
                  Purchase Tutorial Package — {priceFormatted}
                </button>
                <p className="mt-3 text-xs text-slate-500">
                  You&apos;ll complete the standard Ofijan payment steps (transfer + proof upload). Access starts when payment is approved.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-slate-900">Complete your profile first</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Before purchasing the Tutorial Package, please provide the following:
                </p>
                <ul className="mt-3 space-y-2">
                  <RequirementRow ok={eligibility.has_phone} label="Phone Number" />
                  <RequirementRow ok={eligibility.has_department} label="Department" />
                </ul>
                <Link
                  href="/student/profile?focus=academic"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
                >
                  Complete Profile <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        )}

        {/* What you get (only real, department-scoped capabilities) */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm p-6 sm:p-8">
          <h3 className="font-semibold text-slate-900">
            {department ? `Included with your ${department.name} package` : "What's included"}
          </h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 text-sm text-slate-700">
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-green-600" /> Exams for your department</li>
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-green-600" /> Model &amp; practice exams included in the plan</li>
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-green-600" /> Tutorials &amp; learning resources for your department</li>
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-green-600" /> All Premium-level content while active</li>
          </ul>
          {department && (
            <Link
              href="/tutorial"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 hover:text-purple-800"
            >
              Browse your department exams <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
