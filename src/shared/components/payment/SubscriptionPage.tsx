"use client";

import OptimizedImage from "@/shared/components/OptimizedImage";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crown,
  CheckCircle2,
  Circle,
  Loader2,
  Copy,
  Check,
  Upload,
  X,
  AlertCircle,
  Clock,
  CreditCard,
  FileText,
  Building2,
  Smartphone,
  Banknote,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
  Info,
} from "lucide-react";
import { paymentApi, paymentErrorMessage } from "@shared/lib/apiClient";
import { isPaidPlan } from "@/shared/lib/plans";
import { useAuth } from "@/shared/contexts/AuthContext";
import { useAccessGate } from "@/shared/components/AccessGate";
import { premiumUnavailableMessage } from "@shared/lib/accessRules";
import { usePremiumAvailability } from "@shared/hooks/usePremiumAvailability";
import { toast } from "sonner";
import { BACKEND_URL } from "@shared/lib/config";

// ─── Types ──────────────────────────────────────────────────────────────────

type Step =
  | "plans"
  | "instructions"
  | "upload"
  | "waiting"
  | "approved"
  | "rejected"
  | "re-upload";

interface PlanCard {
  id: number;
  name: string;
  price: string;
  currency?: string;
  duration_days: number;
  description?: string | null;
  features?: string[];
  has_unlimited_access?: boolean;
  is_active: boolean;
}

interface PaymentAccountCard {
  id: number;
  name: string;
  account_number: string;
  account_holder_name: string;
  bank_name: string;
  account_type: string;
  instructions?: string | null;
}

interface PaymentInstructionData {
  plan?: PlanCard | null;
  payment_accounts?: PaymentAccountCard[];
  instructions?: Record<string, string> | string | null;
  error?: string | null;
  chapa_enabled?: boolean;
}

interface PaymentRecord {
  id: number;
  plan_id?: number;
  plan?: PlanCard | null;
  amount?: string | number;
  transaction_id?: string;
  payment_method?: string;
  screenshot?: string | null;
  notes?: string | null;
  status?: string;
  admin_note?: string | null;
  reason?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface SubscriptionRecord {
  id?: number;
  plan?: PlanCard | null;
  plan_name?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  expires_at?: string;
  days_remaining?: number;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const STORAGE_BASE = `${BACKEND_URL}/storage/`;

const STEPS: { key: Step; label: string }[] = [
  { key: "plans", label: "Choose Plan" },
  { key: "instructions", label: "Send Payment" },
  { key: "upload", label: "Upload Receipt" },
  { key: "waiting", label: "Verification" },
  { key: "approved", label: "Premium Active" },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

function receiptUrl(path?: string | null): string {
  if (!path) return "";
  return path.startsWith("http") ? path : `${STORAGE_BASE}${path.replace(/^\//, "")}`;
}

function formatDate(value?: string | null): string {
  if (!value) return "N/A";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function daysBetween(end?: string | null): number {
  if (!end) return 0;
  const endMs = new Date(end).getTime();
  if (Number.isNaN(endMs)) return 0;
  return Math.max(0, Math.ceil((endMs - Date.now()) / (1000 * 60 * 60 * 24)));
}

function planFeatures(plan?: PlanCard | null): string[] {
  if (plan?.features && plan.features.length > 0) return plan.features;
  return [
    "Unlimited Exams",
    "AI Study Assistant",
    "Gaming Mode",
    "Leaderboard",
    "Ad-free Experience",
  ];
}

function accountIcon(type?: string) {
  switch (type) {
    case "bank":
      return <Building2 className="w-5 h-5" />;
    case "telebirr":
    case "mobile_money":
      return <Smartphone className="w-5 h-5" />;
    default:
      return <Banknote className="w-5 h-5" />;
  }
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <button
      onClick={copy}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 transition"
      title={label || "Copy"}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// ─── Skeleton ───────────────────────────────────────────────────────────────

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded-xl ${className}`} />;
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function SubscriptionPage() {
  const { isLoggedIn, refreshUser } = useAuth();
  // Access rule: profile complete + department selected BEFORE any upgrade.
  // The shared dialog explains which one is missing; the backend rejects the
  // same request with DEPARTMENT_REQUIRED as the authoritative check.
  const { guard } = useAccessGate();
  const router = useRouter();

  const [step, setStep] = useState<Step>("plans");
  const [plans, setPlans] = useState<PlanCard[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);

  // Department Premium eligibility: below the available-question threshold
  // the whole upgrade flow is replaced by the exact "not available yet"
  // message (count + threshold come from the backend, never hardcoded).
  const { availability: premiumAvailability, ineligible: premiumIneligible } =
    usePremiumAvailability();

  const [selectedPlan, setSelectedPlan] = useState<PlanCard | null>(null);
  const [instructions, setInstructions] = useState<PaymentInstructionData | null>(null);
  const [instructionsLoading, setInstructionsLoading] = useState(false);

  const [latestPayment, setLatestPayment] = useState<PaymentRecord | null>(null);
  const [paymentsLoading, setPaymentsLoading] = useState(true);

  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);

  const [statusRefresh, setStatusRefresh] = useState(0);

  // One-shot deep link from the banner's "Re-upload Receipt" CTA:
  // /student/premium?step=re-upload lands directly on the re-upload form.
  // Consumed on first apply so a later status refresh doesn't bounce the
  // student back after they submit a new receipt.
  const deepLinkStepRef = useRef<Step | null>(null);
  useEffect(() => {
    const step = new URLSearchParams(window.location.search).get("step");
    if (step === "re-upload") deepLinkStepRef.current = "re-upload";
  }, []);

  // Upload form state
  const [txId, setTxId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [duplicatePending, setDuplicatePending] = useState(false);

  // Re-upload state
  const [reUploadFile, setReUploadFile] = useState<File | null>(null);
  const [reUploadPreview, setReUploadPreview] = useState<string | null>(null);
  const [reUploading, setReUploading] = useState(false);
  const [reUploadError, setReUploadError] = useState<string | null>(null);
  const [reUploadReason, setReUploadReason] = useState<string | null>(null);

  // ── Verify Chapa ──────────────────────────────────────────────────────
  const verifyChapa = async (txRef: string) => {
    setPaymentsLoading(true);
    try {
        const res = await paymentApi.verifyChapa(txRef);
        // A successful request is not a successful payment: only the verified
        // Chapa status unlocks Premium, everything else is pending/failed.
        const status = String(res?.data?.status ?? "").toLowerCase();
        if (res.success && status === "success") {
            toast.success("Payment verified — Premium is now active.");
            await refreshUser();
            setStatusRefresh((n) => n + 1);
        } else if (res.success) {
            toast.info(res.message || "Chapa hasn't confirmed this payment yet. Check again in a moment.");
            setStatusRefresh((n) => n + 1);
        } else {
            toast.error(res.message || "Payment verification failed");
        }
    } catch (e) {
        toast.error("Payment verification failed");
    } finally {
        setPaymentsLoading(false);
        // Clear query param
        window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  useEffect(() => {
    const txRef = new URLSearchParams(window.location.search).get("tx_ref");
    if (txRef) {
        verifyChapa(txRef);
    }
  }, []);

  // ── Load plans ─────────────────────────────────────────────────────────
  const loadPlans = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    try {
      const res = await paymentApi.getPlans();
      const raw: any[] = res.plans || [];
      const active = raw
        // isPaidPlan excludes the free tier (price = 0) — the default account
        // state is not a purchasable plan, so it must never appear as a payment card.
        .filter((p) => p.is_active !== false && isPaidPlan(p))
        .map((p) => ({
          id: p.id,
          name: p.name || "Plan",
          price: String(p.price ?? "0"),
          currency: p.currency,
          duration_days: Number(p.duration_days) || 0,
          description: p.description ?? null,
          features: Array.isArray(p.features) ? p.features : undefined,
          has_unlimited_access: Boolean(p.has_unlimited_access),
          is_active: p.is_active !== false,
        }));
      setPlans(active);
    } catch (e: any) {
      setPlansError(e?.message || "Failed to load plans. Please try again.");
    } finally {
      setPlansLoading(false);
    }
  }, []);

  // ── Load payment status + subscription ────────────────────────────────
  const loadStatus = useCallback(async () => {
    setPaymentsLoading(true);

    try {
    const [payRes, pendingRes, subRes] = await Promise.allSettled([
      paymentApi.getMyPayments(),
      paymentApi.getMyPendingPayment(),
      paymentApi.getMySubscription(),
    ]);

    let payment: PaymentRecord | null = null;
    if (payRes.status === "fulfilled") {
      const list = payRes.value?.payments?.data || [];
      if (list.length > 0) {
        const sorted = [...list].sort(
          (a: any, b: any) =>
            new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime(),
        );
        payment = sorted[0] as PaymentRecord;
      }
    }

    // Authoritative pending check — a pending payment blocks new uploads.
    let pendingPayment: PaymentRecord | null = null;
    if (pendingRes.status === "fulfilled" && pendingRes.value) {
      pendingPayment = pendingRes.value as PaymentRecord;
      if (!payment) payment = pendingPayment;
    }

    let sub: SubscriptionRecord | null = null;
    if (subRes.status === "fulfilled") {
      sub = (subRes.value?.subscription ?? null) as SubscriptionRecord | null;
      if (sub && typeof sub === "object" && Object.keys(sub).length === 0) sub = null;
    }

    setLatestPayment(payment);
    setSubscription(sub);
    setDuplicatePending(Boolean(pendingPayment));

    // Derive the step from the latest payment state.
    const status = String(payment?.status || "").toLowerCase();
    if (status === "pending" || pendingPayment) {
      setStep("waiting");
    } else if (status === "re_upload_requested" || status === "re-upload-requested") {
      setStep("re-upload");
      setReUploadReason(
        payment?.reason || payment?.admin_note || "Your receipt needs to be re-uploaded.",
      );
    } else if (status === "rejected") {
      setStep("rejected");
    } else if (status === "approved") {
      setStep("approved");
    } else if (sub && String(sub.status).toLowerCase() === "active") {
      setStep("approved");
    } else {
      setStep("plans");
    }

    // A deep link to the re-upload step overrides the derived step so the
    // banner's rose "Re-upload Receipt" CTA lands directly on the re-upload
    // form. Only honored when the latest payment actually needs a re-upload
    // (rejected / re-upload requested) — a stale or bookmarked
    // ?step=re-upload URL must never unlock the upload form while a payment
    // is still awaiting review, is approved, or when no payment exists.
    const needsAction =
      status === "rejected" ||
      status === "re_upload_requested" ||
      status === "re-upload-requested";
    if (deepLinkStepRef.current === "re-upload" && needsAction) {
      setStep("re-upload");
      setReUploadReason(
        payment?.reason ||
          payment?.admin_note ||
          "Your receipt needs to be re-uploaded.",
      );
      deepLinkStepRef.current = null;
    }

    } finally {
      setPaymentsLoading(false);
      setSubscriptionLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    loadPlans();
    loadStatus();
  }, [isLoggedIn, loadPlans, loadStatus]);

  useEffect(() => {
    if (!statusRefresh) return;
    loadStatus();
  }, [statusRefresh, loadStatus]);

  // Redirect to login when signed out.
  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/login");
    }
  }, [isLoggedIn, router]);

  useEffect(() => {
    if (step === 'approved') {
        const returnExamId = sessionStorage.getItem('ofijan:premium:return_exam');
        if (returnExamId) {
            sessionStorage.removeItem('ofijan:premium:return_exam');
            sessionStorage.setItem('ofijan:premium:show_restricted_modes', 'true');
            router.push(`/student/exam/${returnExamId}`);
        }
    }
  }, [step, router]);

  // ── Plan selection → fetch instructions ───────────────────────────────
  const handlePlanSelect = async (plan: PlanCard) => {
    if (!guard({ kind: "content" })) return;
    // Backend would reject this purchase anyway — hide/disable, don't tease.
    if (premiumIneligible) return;
    setSelectedPlan(plan);
    setInstructionsLoading(true);
    setUploadError(null);
    try {
      const res: any = await paymentApi.getPlanPaymentInstructions(plan.id);
      const data = res?.data ?? res ?? {};
      setInstructions({
        plan: data.plan ?? plan,
        payment_accounts: Array.isArray(data.payment_accounts) ? data.payment_accounts : [],
        instructions:
          typeof data.instructions === "object" ? data.instructions : data.instructions ?? null,
        // Backend only sends this once a Chapa secret key is configured; when
        // it is absent the secure checkout must stay hidden.
        chapa_enabled: data.chapa_enabled === true,
      });
      setStep("instructions");
    } catch (e: any) {
      // Show the error in the instructions step instead of a dead-end.
      const msg =
        e?.message || "Unable to load payment instructions. Please try again.";
      setInstructions({ plan, payment_accounts: [], instructions: null, error: msg });
      setStep("instructions");
    } finally {
      setInstructionsLoading(false);
    }
  };

  const handleChapaPayment = async () => {
    if (!selectedPlan) return;
    try {
        const res = await paymentApi.initiateChapa(selectedPlan.id);
        if (res.success && res.data.checkout_url) {
            window.location.href = res.data.checkout_url;
        } else if (res.data?.requires_verification && res.data?.tx_ref) {
            // The previous checkout's outcome is unknown — confirm it rather
            // than starting a second charge.
            window.location.href = `/payment/result?tx_ref=${encodeURIComponent(res.data.tx_ref)}`;
        } else {
            toast.error(res.message || "Failed to initiate Chapa payment");
        }
    } catch (e: any) {
        toast.error(e?.message || "Failed to initiate Chapa payment");
    }
  };

  const paymentAccounts = useMemo(
    () => instructions?.payment_accounts || [],
    [instructions],
  );

  const instructionSteps = useMemo(() => {
    const raw = instructions?.instructions;
    if (!raw) return [];
    if (typeof raw === "string") return [{ text: raw }];
    return Object.entries(raw)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, text]) => ({ text }));
  }, [instructions]);

  // ── File handling (upload) ────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log("File changed:", file);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please upload an image file (JPG, PNG).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError("File size must be less than 4MB.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setScreenshot(file);
    setPreview(URL.createObjectURL(file));
    setUploadError(null);
  };

  // ── Submit proof ──────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Submitting payment proof...");
    if (!guard({ kind: "content" })) {
      console.warn("Guard check failed");
      return;
    }
    if (premiumIneligible) {
      console.warn("Premium ineligible");
      return;
    }
    if (!selectedPlan) {
      console.warn("No plan selected");
      return;
    }
    if (duplicatePending) {
      console.log("Duplicate pending, redirecting to waiting");
      // A payment is already awaiting admin review — do not submit again.
      setStep("waiting");
      setStatusRefresh((n) => n + 1);
      toast.info("Payment already pending", {
        description: "Please wait for the admin to approve or reject your current payment.",
      });
      return;
    }
    if (!screenshot) {
      console.warn("No screenshot provided");
      setUploadError("Please upload a payment receipt screenshot.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      // Keep the payload strictly to the documented submit-proof contract:
      // plan_id, amount, screenshot, transaction_id, payment_method, notes.
      // (payment_date / payment_account_id are not part of that contract and
      // can trigger a 500 on the backend.)
      const fd = new FormData();
      fd.append("plan_id", String(selectedPlan.id));
      fd.append("amount", selectedPlan.price);
      fd.append("screenshot", screenshot);
      if (txId.trim()) fd.append("transaction_id", txId.trim());
      if (paymentMethod) fd.append("payment_method", paymentMethod);
      if (notes.trim()) fd.append("notes", notes.trim());

      console.log("Sending API request with FormData...");
      await paymentApi.submitPaymentProof(fd);
      console.log("API request successful");
      toast.success("Payment proof submitted!", {
        description: "Your payment is now waiting for verification.",
      });
      setStep("waiting");
      setStatusRefresh((n) => n + 1);
    } catch (err: any) {
      console.error("API submission error:", err);
      if (err?.status === 409) {
        setDuplicatePending(true);
        setStep("waiting");
        setStatusRefresh((n) => n + 1);
        toast.info("Payment already pending", {
          description: "You already have a payment awaiting verification.",
        });
      } else {
        const msg = paymentErrorMessage(err, "Failed to submit payment proof. Please try again.");
        setUploadError(msg);
        toast.error(msg);
      }
    } finally {
      setUploading(false);
    }
  };

  // ── Re-upload ─────────────────────────────────────────────────────────
  const handleReUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setReUploadError("Please upload an image file (JPG, PNG).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setReUploadError("File size must be less than 4MB.");
      return;
    }
    if (reUploadPreview) URL.revokeObjectURL(reUploadPreview);
    setReUploadFile(file);
    setReUploadPreview(URL.createObjectURL(file));
    setReUploadError(null);
  };

  const handleReUpload = async () => {
    if (duplicatePending) {
      // A payment is already awaiting admin review — do not re-upload.
      setStep("waiting");
      setStatusRefresh((n) => n + 1);
      toast.info("Payment already pending", {
        description: "Please wait for the admin to approve or reject your current payment.",
      });
      return;
    }
    if (!latestPayment) return;
    if (!reUploadFile) {
      setReUploadError("Please upload a new receipt screenshot.");
      return;
    }
    setReUploading(true);
    setReUploadError(null);
    try {
      const fd = new FormData();
      fd.append("screenshot", reUploadFile);
      await paymentApi.reUploadPaymentProof(latestPayment.id, fd);
      toast.success("New receipt submitted!", {
        description: "It is now pending verification again.",
      });
      if (reUploadPreview) URL.revokeObjectURL(reUploadPreview);
      setReUploadFile(null);
      setReUploadPreview(null);
      setStep("waiting");
      setStatusRefresh((n) => n + 1);
    } catch (err: any) {
      const msg = paymentErrorMessage(err, "Failed to re-upload. Please try again.");
      setReUploadError(msg);
      toast.error(msg);
    } finally {
      setReUploading(false);
    }
  };

  const isPremiumActive =
    subscription && String(subscription.status).toLowerCase() === "active";

  // ── Step renderers ────────────────────────────────────────────────────

  const renderHeader = () => (
    <div className="text-center mb-8">
      <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary-dark rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/25">
        <Crown className="w-8 h-8 text-white" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-2">
        Premium Subscription
      </h1>
      <p className="text-gray-600">
        Unlock unlimited exams, gaming mode, AI explanations, and more.
      </p>
    </div>
  );

  const renderStatusCard = () => {
    if (!isPremiumActive) return null;
    const planName =
      subscription?.plan?.name ||
      subscription?.plan_name ||
      latestPayment?.plan?.name ||
      "Premium";
    const expires = subscription?.end_date || subscription?.expires_at;
    const started = subscription?.start_date;
    const remaining = subscription?.days_remaining ?? daysBetween(expires);

    return (
      <div className="bg-gradient-to-br from-primary via-[#594fb6] to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-primary/20 mb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">Premium Subscription</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="px-3 py-1 rounded-full bg-green-400/20 text-green-200 text-xs font-bold uppercase tracking-wide">
                  {String(subscription?.status || "Active").replace(/_/g, " ")}
                </span>
                <span className="text-white/80 text-sm font-medium">{planName}</span>
              </div>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-primary rounded-xl font-bold text-sm hover:scale-105 transition shadow-lg"
          >
            Go to Home <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-8">
          <div className="bg-white/10 rounded-2xl p-4">
            <p className="text-xs text-white/70 font-semibold uppercase tracking-wide mb-1">Started</p>
            <p className="font-bold">{formatDate(started)}</p>
          </div>
          <div className="bg-white/10 rounded-2xl p-4">
            <p className="text-xs text-white/70 font-semibold uppercase tracking-wide mb-1">Expires</p>
            <p className="font-bold">{formatDate(expires)}</p>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 col-span-2 md:col-span-1">
            <p className="text-xs text-white/70 font-semibold uppercase tracking-wide mb-1">
              Days Remaining
            </p>
            <p className="font-bold text-2xl">{remaining}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderProgress = () => {
    const order: Step[] = ["plans", "instructions", "upload", "waiting", "approved"];
    const currentIndex = order.indexOf(step);
    // For re-upload / rejected, the user is effectively back at the upload stage.
    const shown =
      step === "re-upload" || step === "rejected" ? order.slice(0, 3) : order;
    const effectiveIndex =
      step === "re-upload" || step === "rejected" ? 2 : currentIndex;

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-8">
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar">
          {shown.map((s, i) => {
            const isCurrent = i === effectiveIndex;
            const isDone =
              s === "approved" ? step === "approved" : i < effectiveIndex || step === "approved";
            const Icon = isDone ? CheckCircle2 : isCurrent ? Loader2 : Circle;
            return (
              <div key={s} className="flex items-center flex-1 min-w-[90px]">
                <div className="flex flex-col items-center gap-1.5 w-full">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                      isDone
                        ? "bg-green-500 text-white"
                        : isCurrent
                        ? "bg-primary text-white animate-pulse"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    {isCurrent ? (
                      <Icon className="w-5 h-5 animate-spin" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] sm:text-xs font-bold text-center whitespace-nowrap ${
                      isDone ? "text-green-600" : isCurrent ? "text-primary" : "text-gray-400"
                    }`}
                  >
                    {STEPS.find((x) => x.key === s)?.label || s}
                  </span>
                </div>
                {i < shown.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 mb-5 rounded-full ${
                      i < currentIndex || step === "approved" ? "bg-green-500" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderPlans = () => {
    if (premiumIneligible) {
      return (
        <div className="bg-white border border-amber-200 rounded-3xl p-8 sm:p-10 text-center">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Crown className="w-8 h-8 text-amber-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-3">
            Premium is not available yet
          </h3>
          <p className="text-gray-600 max-w-xl mx-auto leading-relaxed">
            {premiumAvailability?.message ||
              premiumUnavailableMessage(premiumAvailability?.min_questions)}
          </p>
          <p className="text-sm text-gray-500 mt-4 max-w-lg mx-auto">
            All current questions stay free — keep practicing them while we add more
            questions and study materials for your department.
          </p>
          {premiumAvailability && (
            <p className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-bold">
              {premiumAvailability.available_questions} / {premiumAvailability.min_questions}{" "}
              questions ready
            </p>
          )}
          <div className="mt-7">
            <Link
              href="/student/exam"
              className="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-xl transition text-sm"
            >
              Back to Exams
            </Link>
          </div>
        </div>
      );
    }

    if (plansLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-3xl border border-gray-100 p-8">
              <Skeleton className="h-6 w-2/3 mb-4" />
              <Skeleton className="h-10 w-1/2 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-4/5 mb-6" />
              <Skeleton className="h-11 w-full" />
            </div>
          ))}
        </div>
      );
    }

    if (plansError) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="text-red-600 font-semibold mb-4">{plansError}</p>
          <button
            onClick={loadPlans}
            className="px-5 py-2.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition"
          >
            Try Again
          </button>
        </div>
      );
    }

    const paidPlans = plans.filter(isPaidPlan);

    // The free tier is the default account state, not a purchasable plan —
    // never render it as a selectable payment card.
    if (plans.length === 0 || paidPlans.length === 0) {
      return (
        <div className="bg-white border border-dashed border-gray-200 rounded-3xl p-12 text-center">
          <Crown className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No subscription plans are available.</h3>
          <p className="text-gray-500">Please check back soon.</p>
        </div>
      );
    }

    const cards = paidPlans;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((plan, idx) => {
          const features = planFeatures(plan);
          return (
            <button
              key={plan.id}
              onClick={() => handlePlanSelect(plan)}
              className={`relative text-left bg-white rounded-3xl border-2 p-7 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group ${
                selectedPlan?.id === plan.id
                  ? "border-primary ring-4 ring-primary/15 shadow-xl"
                  : "border-gray-100 hover:border-primary/40"
              }`}
            >
              {idx === 0 && paidPlans.length > 0 && (
                <span className="absolute -top-3 right-5 px-3 py-1 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-yellow-950 text-[10px] font-extrabold uppercase tracking-wider shadow-md">
                  Popular
                </span>
              )}

              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center">
                  <Crown className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-extrabold text-gray-900 capitalize">{plan.name}</h3>
              </div>

              <div className="mb-4">
                <span className="text-4xl font-extrabold text-gray-900">{plan.price}</span>
                <span className="text-gray-500 font-medium ml-1">ETB</span>
              </div>
              <p className="text-sm text-gray-500 mb-5">
                {plan.duration_days} days access
                {plan.description ? ` · ${plan.description}` : ""}
              </p>

              <div className="space-y-2.5 mb-7">
                {features.map((f) => (
                  <div key={f} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{f}</span>
                  </div>
                ))}
              </div>

              <span className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-sm transition group-hover:shadow-lg group-hover:shadow-primary/25">
                {instructionsLoading && selectedPlan?.id === plan.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : null}
                Choose Plan
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  const renderInstructions = () => {
    const plan = instructions?.plan || selectedPlan;
    if (instructionsLoading) {
      return (
        <div className="space-y-6">
          <Skeleton className="h-8 w-1/2" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
        </div>
      );
    }

    if (instructions?.error) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="text-red-600 font-semibold mb-4">{instructions.error}</p>
          <button
            onClick={() => setStep("plans")}
            className="px-5 py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition"
          >
            Back to Plans
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {/* Selected plan summary */}
        <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/15 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-1">
              Selected Plan
            </p>
            <h3 className="text-2xl font-extrabold text-gray-900 capitalize">{plan?.name}</h3>
            <p className="text-gray-500 text-sm">
              {plan?.price} ETB · {plan?.duration_days} days access
            </p>
          </div>
          <button
            onClick={() => setStep("plans")}
            className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl text-sm font-bold transition"
          >
            Change Plan
          </button>
        </div>

        {/* Payment steps */}
        {instructionSteps.length > 0 && (
          <div>
            <h3 className="text-lg font-extrabold text-gray-900 mb-4 flex items-center gap-2">
              <Info className="w-5 h-5 text-primary" />
              How to Pay
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {instructionSteps.map((s, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-gray-100 p-5 relative shadow-sm"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-extrabold flex items-center justify-center mb-3">
                    {i + 1}
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payment accounts */}
        <div>
          <h3 className="text-lg font-extrabold text-gray-900 mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            Payment Accounts
          </h3>
          {paymentAccounts.length === 0 && !instructions?.chapa_enabled ? (
            <div className="bg-white border border-dashed border-gray-200 rounded-2xl p-8 text-center">
              <p className="text-gray-500">No payment accounts available.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {instructions?.chapa_enabled && (
                <button
                  onClick={handleChapaPayment}
                  className="bg-white rounded-2xl border border-primary p-6 shadow-sm hover:shadow-md transition text-left"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">Pay with Chapa</h4>
                      <p className="text-xs text-primary font-bold">Recommended</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600">Secure online payment via Chapa.</p>
                </button>
              )}
              {paymentAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      {accountIcon(acc.account_type)}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">{acc.name}</h4>
                      <p className="text-xs text-gray-500">{acc.bank_name}</p>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-gray-500">Account Holder</p>
                      <p className="text-sm font-semibold text-gray-900">{acc.account_holder_name}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-gray-500">Account Number</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-mono font-semibold text-gray-900">
                          {acc.account_number}
                        </p>
                        <CopyButton text={acc.account_number} />
                      </div>
                    </div>
                    {acc.instructions && (
                      <p className="text-xs text-gray-500 pt-2 border-t border-gray-50">
                        {acc.instructions}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Continue */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => setStep("upload")}
            className="flex-1 py-3.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold transition shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
          >
            I Have Made Payment <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setStep("plans")}
            className="px-6 py-3.5 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl font-bold transition"
          >
            Back
          </button>
        </div>
      </div>
    );
  };

  const renderUpload = () => {
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-2">
          <Upload className="w-6 h-6 text-primary" />
          <h2 className="text-2xl font-extrabold text-gray-900">Upload Payment Proof</h2>
        </div>
        <p className="text-gray-500 text-sm mb-8">
          After sending the payment, upload your receipt so our team can verify it.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {uploadError && (
            <div role="alert" className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" aria-hidden="true" />
              <p className="text-sm text-red-600">{uploadError}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="payment-tx-id" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Transaction ID
              </label>
              <input
                id="payment-tx-id"
                name="transaction_id"
                type="text"
                autoComplete="off"
                value={txId}
                onChange={(e) => setTxId(e.target.value)}
                placeholder="e.g. TRX-1234567890"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
              />
            </div>
            <div>
              <label htmlFor="payment-amount" className="block text-sm font-semibold text-gray-700 mb-1.5">Amount (ETB)</label>
              <input
                id="payment-amount"
                type="text"
                value={`${selectedPlan?.price || ""} ETB`}
                readOnly
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label htmlFor="payment-method" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Payment Method
              </label>
              <select
                id="payment-method"
                name="payment_method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
              >
                <option value="">Select method</option>
                {paymentAccounts.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name} ({a.bank_name})
                  </option>
                ))}
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="payment-receipt" id="payment-receipt-label" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Receipt Screenshot <span aria-hidden="true">*</span>
              <span className="sr-only">(required)</span>
            </label>
            {preview ? (
              <div className="relative">
                <OptimizedImage
                  src={preview}
                  alt="Receipt preview"
                  className="w-full max-h-64 object-contain rounded-xl border border-gray-200 bg-gray-50"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (preview) URL.revokeObjectURL(preview);
                    setScreenshot(null);
                    setPreview(null);
                  }}
                  aria-label="Remove receipt screenshot"
                  className="absolute top-3 right-3 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="w-4 h-4 text-gray-600" aria-hidden="true" />
                </button>
              </div>
            ) : (
              // The real file input stays in the tab order (visually hidden, not
              // display:none) so keyboard and screen-reader users can choose a
              // file; the dashed box shows its focus ring.
              <label className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-primary transition-colors cursor-pointer block focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/40">
                <input
                  id="payment-receipt"
                  name="receipt"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleFileChange}
                  aria-required="true"
                  aria-labelledby="payment-receipt-label payment-receipt-cta"
                  aria-describedby="payment-receipt-hint"
                  className="sr-only"
                />
                <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" aria-hidden="true" />
                <p id="payment-receipt-cta" className="text-sm text-gray-600 mb-1">Click to upload receipt screenshot</p>
                <p id="payment-receipt-hint" className="text-xs text-gray-500">JPG, PNG (max 4MB)</p>
              </label>
            )}
          </div>

          <div>
            <label htmlFor="payment-notes" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Notes <span className="text-gray-500 font-normal">(Optional)</span>
            </label>
            <textarea
              id="payment-notes"
              name="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Any additional information about your payment..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-3.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold transition shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Submit Payment Proof
              </>
            )}
          </button>
        </form>
      </div>
    );
  };

  const renderWaiting = () => {
    const pending = duplicatePending || String(latestPayment?.status).toLowerCase() === "pending";
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 sm:p-12 text-center max-w-xl mx-auto">
        <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Clock className="w-10 h-10 text-yellow-600" />
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">
          {duplicatePending
            ? "You already have a payment awaiting verification."
            : "Payment Submitted Successfully"}
        </h2>
        <p className="text-gray-500 mb-8">
          {duplicatePending
            ? "Please wait for the admin to review your existing submission before starting a new one."
            : "Your payment is waiting for verification by our team."}
        </p>

        <div className="flex flex-col items-center gap-3 mb-8">
          <span className="px-5 py-2 rounded-full bg-yellow-100 text-yellow-700 text-sm font-extrabold uppercase tracking-wide flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
            Status: Pending
          </span>
          <p className="text-sm text-gray-500">Our team will review your payment within 24 hours.</p>
        </div>

        {latestPayment?.screenshot && (
          <Image
            src={receiptUrl(latestPayment.screenshot)}
            alt="Submitted receipt"
            width={384}
            height={192}
            className="max-h-48 mx-auto rounded-xl border border-gray-200 mb-8 object-contain"
          />
        )}

        <button
          onClick={() => setStatusRefresh((n) => n + 1)}
          className="inline-flex items-center gap-2 px-5 py-2.5 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl font-bold text-sm transition"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Status
        </button>
      </div>
    );
  };

  const renderApproved = () => {
    const expires = subscription?.end_date || subscription?.expires_at;
    const remaining = subscription?.days_remaining ?? daysBetween(expires);
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-green-100 p-8 sm:p-12 text-center max-w-xl mx-auto">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Crown className="w-10 h-10 text-green-600" />
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Payment Successful</h2>
        <p className="text-gray-500 mb-8">
          Your payment has been verified successfully. Your Premium subscription is active.
        </p>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-green-50 rounded-2xl p-4">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Expires On</p>
            <p className="font-extrabold text-gray-900">{formatDate(expires)}</p>
          </div>
          <div className="bg-green-50 rounded-2xl p-4">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">
              Days Remaining
            </p>
            <p className="font-extrabold text-gray-900">{remaining}</p>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold transition shadow-lg shadow-primary/20"
        >
          Go to Home <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    );
  };

  const renderRejected = () => {
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-red-100 p-8 sm:p-12 text-center max-w-xl mx-auto">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-10 h-10 text-red-500" />
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Payment Rejected</h2>
        <p className="text-gray-500 mb-6">
          {latestPayment?.reason ||
            latestPayment?.admin_note ||
            "Your payment could not be verified. Please try again with a valid receipt."}
        </p>
        <button
          onClick={() => {
            setStep("plans");
            setSelectedPlan(null);
          }}
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold transition shadow-lg shadow-primary/20"
        >
          Start a New Payment <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const renderReUpload = () => {
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-orange-100 p-6 sm:p-8 max-w-xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <Upload className="w-6 h-6 text-orange-500" />
          <h2 className="text-2xl font-extrabold text-gray-900">Upload New Receipt</h2>
        </div>
        <p className="text-gray-500 text-sm mb-6">
          {reUploadReason || "Your previous receipt needs to be replaced. Please upload a clearer one."}
        </p>

        {reUploadError && (
          <div role="alert" className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl mb-5">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" aria-hidden="true" />
            <p className="text-sm text-red-600">{reUploadError}</p>
          </div>
        )}

        {reUploadPreview ? (
          <div className="relative mb-6">
            <OptimizedImage
              src={reUploadPreview}
              alt="New receipt preview"
              className="w-full max-h-64 object-contain rounded-xl border border-gray-200 bg-gray-50"
            />
            <button
              type="button"
              onClick={() => {
                if (reUploadPreview) URL.revokeObjectURL(reUploadPreview);
                setReUploadFile(null);
                setReUploadPreview(null);
              }}
              aria-label="Remove new receipt screenshot"
              className="absolute top-3 right-3 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <X className="w-4 h-4 text-gray-600" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <label className="border-2 border-dashed border-orange-200 rounded-xl p-8 text-center hover:border-orange-400 transition-colors cursor-pointer block mb-6 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/40">
            <input
              id="payment-reupload-receipt"
              name="receipt"
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              onChange={handleReUploadFile}
              aria-describedby="payment-reupload-hint"
              className="sr-only"
            />
            <Upload className="w-10 h-10 text-orange-400 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm text-gray-600 mb-1">Click to upload a new receipt screenshot</p>
            <p id="payment-reupload-hint" className="text-xs text-gray-500">JPG, PNG (max 4MB)</p>
          </label>
        )}

        <button
          onClick={handleReUpload}
          disabled={reUploading}
          className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold transition shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {reUploading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              Submit New Receipt
            </>
          )}
        </button>
      </div>
    );
  };

  const renderPaymentStatus = () => {
    if (!latestPayment && step !== "plans") return null;
    const status = String(latestPayment?.status || "").toLowerCase();

    const statusStyle = (() => {
      switch (status) {
        case "approved":
          return { badge: "bg-green-100 text-green-700", dot: "bg-green-500" };
        case "rejected":
          return { badge: "bg-red-100 text-red-700", dot: "bg-red-500" };
        case "re_upload_requested":
        case "re-upload-requested":
          return { badge: "bg-orange-100 text-orange-700", dot: "bg-orange-500" };
        case "pending":
          return { badge: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" };
        default:
          return { badge: "bg-gray-100 text-gray-600", dot: "bg-gray-400" };
      }
    })();

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-gray-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Payment Status
          </h3>
          <button
            onClick={() => setStatusRefresh((n) => n + 1)}
            className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {!latestPayment ? (
          <p className="text-sm text-gray-500">
            You have not submitted any payments yet.
          </p>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-0.5">Plan</p>
                <p className="font-bold text-gray-900 capitalize">
                  {latestPayment.plan?.name || "Premium"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-0.5">Amount</p>
                <p className="font-bold text-gray-900">{latestPayment.amount || "—"} ETB</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-0.5">Submitted</p>
                <p className="font-semibold text-gray-700">{formatDate(latestPayment.created_at)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-0.5">Status</p>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold capitalize ${statusStyle.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                  {status.replace(/_/g, " ")}
                </span>
              </div>
            </div>
            {latestPayment.screenshot && (
              <a
                href={receiptUrl(latestPayment.screenshot)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl text-xs font-bold transition flex-shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                View Receipt
              </a>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderStepContent = () => {
    switch (step) {
      case "instructions":
        return renderInstructions();
      case "upload":
        return renderUpload();
      case "waiting":
        return renderWaiting();
      case "approved":
        return renderApproved();
      case "rejected":
        return renderRejected();
      case "re-upload":
        return renderReUpload();
      default:
        return renderPlans();
    }
  };

  return (
    <div className="bg-gray-50 flex flex-col">
      <div className="flex-1">
        <div className="max-w-5xl mx-auto px-4 py-8">
          {renderHeader()}
          {renderStatusCard()}
          {renderProgress()}
          {renderPaymentStatus()}
          {paymentsLoading && subscriptionLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            renderStepContent()
          )}
        </div>
      </div>
    </div>
  );
}
