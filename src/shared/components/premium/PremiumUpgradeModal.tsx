"use client";

import { useState, useRef, useEffect } from "react";
import {
  ShieldCheck,
  Upload,
  X,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
  Copy,
  Check,
  Crown,
  Sparkles,
  Building2,
} from "lucide-react";
import OptimizedImage from "@/shared/components/OptimizedImage";
import { paymentApi, paymentErrorMessage } from "@shared/lib/apiClient";
import { apiClient } from "@shared/lib/apiClient";
import { premiumUnavailableMessage } from "@shared/lib/accessRules";
import { usePremiumAvailability } from "@shared/hooks/usePremiumAvailability";
import { isPaidPlan } from "@shared/lib/plans";
import { usePaymentUploadGate } from "@shared/hooks/usePaymentUploadGate";
import { useAuth } from "@shared/contexts/AuthContext";
import { usePathname, useRouter } from "next/navigation";
import { loginRedirectHref } from "@shared/lib/authRedirect";

export interface PremiumUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  examName?: string;
  departmentName?: string;
  variant?: 'modal' | 'inline';
}

export default function PremiumUpgradeModal({
  isOpen,
  onClose,
  onSuccess,
  examName,
  departmentName,
  variant = 'modal',
}: PremiumUpgradeModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [paymentAccounts, setPaymentAccounts] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [copiedAccountId, setCopiedAccountId] = useState<number | string | null>(null);

  // A payment awaiting admin review blocks the upload form until the admin approves or rejects it.
  const { gateLoading, blockedPayment, checkGate, setBlocked } = usePaymentUploadGate(isOpen);

  // Department Premium eligibility
  const { availability, ineligible } = usePremiumAvailability();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Payment accounts are only for signed-in students: a visitor who opens a
  // premium exam goes to the login page (and comes back here afterwards).
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const sendToLogin = isOpen && !authLoading && !isLoggedIn;
  useEffect(() => {
    if (sendToLogin) router.replace(loginRedirectHref(pathname));
  }, [sendToLogin, router, pathname]);

  useEffect(() => {
    if (!isOpen || !isLoggedIn) return;
    if (paymentAccounts.length === 0 || plans.length === 0) {
      setAccountsLoading(true);
      Promise.all([
        apiClient.payment.getPaymentAccounts(),
        apiClient.payment.getPlans(),
      ])
        .then(([acctRes, planRes]) => {
          setPaymentAccounts(acctRes.accounts || []);
          // Fetch and retain all purchasable paid plans
          const availablePlans = (planRes.plans || []).filter(
            (p: any) => isPaidPlan(p) && !p.name?.toLowerCase().includes("tutorial")
          );
          setPlans(availablePlans);

          // Default selection to recommended (yearly) plan or first available paid plan
          if (availablePlans.length > 0 && !selectedPlanId) {
            const recommended =
              availablePlans.find((p: any) => p.name?.toLowerCase().includes("premium")) ||
              availablePlans[0];
            setSelectedPlanId(recommended.id);
          }
        })
        .finally(() => setAccountsLoading(false));
    }
  }, [isOpen, isLoggedIn, paymentAccounts.length, plans.length, selectedPlanId]);

  const activePlan =
    plans.find((p: any) => p.id === selectedPlanId) ||
    plans.find((p: any) => p.name?.toLowerCase().includes("premium")) ||
    plans[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setUploadStatus("error");
        setUploadError("File size exceeds 10MB limit. Please upload a smaller image or document.");
        return;
      }
      setSelectedFile(file);
      setUploadError(null);
      setUploadStatus("idle");
      if (file.type.startsWith("image/")) {
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        setPreviewUrl(null);
      }
    }
  };

  const copyToClipboard = (text: string, id: number | string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedAccountId(id);
      setTimeout(() => setCopiedAccountId(null), 2000);
    }
  };

  const handleUploadProof = async () => {
    if (ineligible) {
      setUploadStatus("error");
      setUploadError(availability?.message || premiumUnavailableMessage(availability?.min_questions));
      return;
    }
    if (!selectedFile || !activePlan) {
      setUploadStatus("error");
      setUploadError(
        activePlan
          ? "Please select your payment receipt screenshot before submitting."
          : "Subscription plans are currently loading. Please try again in a moment."
      );
      return;
    }

    setIsUploading(true);
    setUploadStatus("idle");
    setUploadError(null);

    try {
      const fd = new FormData();
      fd.append("plan_id", String(activePlan.id));
      if (activePlan.price != null) fd.append("amount", String(activePlan.price));
      fd.append("screenshot", selectedFile);

      await paymentApi.submitPaymentProof(fd);
      setUploadStatus("success");
      onSuccess?.();
      setTimeout(() => {
        onClose();
        setUploadStatus("idle");
        setSelectedFile(null);
        setPreviewUrl(null);
      }, 2500);
    } catch (err: any) {
      if (err?.status === 409) {
        setBlocked({ status: "pending" });
        checkGate();
        setUploadStatus("error");
        setUploadError("You already have a payment awaiting review. Please wait for the admin to approve or reject it.");
      } else if (err?.status === 401) {
        setUploadStatus("error");
        setUploadError("Your session has expired. Please log in again to submit your payment proof.");
      } else {
        setUploadStatus("error");
        setUploadError(paymentErrorMessage(err, "Failed to upload payment proof. Please try again."));
      }
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  if (authLoading || !isLoggedIn) {
    return (
      <div className="flex min-h-[240px] items-center justify-center gap-2 text-sm text-gray-500" role="status">
        <Loader2 className="h-5 w-5 animate-spin text-[#594fb6]" aria-hidden />
        {authLoading ? "Loading…" : "Taking you to sign in…"}
      </div>
    );
  }

  return (
    <div
      onClick={variant === 'modal' ? onClose : undefined}
      className={
        variant === 'modal'
          ? "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-[fadeIn_0.2s_ease-out]"
          : "w-full max-w-xl mx-auto my-6"
      }
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col border border-gray-100"
      >
        {/* Header */}
        <div className="relative bg-gradient-to-br from-[#594fb6] via-[#4d43a8] to-[#3f3594] text-white p-6 sm:p-7 shrink-0 overflow-hidden">
          <div className="absolute -top-10 -right-10 w-36 h-36 bg-white/10 rounded-full blur-xl pointer-events-none" />
          {variant === 'modal' && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 bg-white/15 hover:bg-white/25 text-white rounded-full transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center ring-2 ring-white/30 shadow-md shrink-0">
              <Crown className="w-6 h-6 text-amber-300 drop-shadow-sm" />
            </div>
            <div className="min-w-0 pr-6">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[10px] font-bold uppercase tracking-wider mb-1 border border-amber-300/30">
                <Sparkles className="w-3 h-3" />
                {examName ? "Unlock Premium Exam" : "Upgrade to Premium"}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-white truncate tracking-tight">
                {examName ? `Access "${examName}"` : "Premium Subscription"}
              </h3>
              {departmentName && (
                <div className="flex items-center gap-1 text-xs text-white/80 mt-0.5">
                  <Building2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">Department: <strong>{departmentName}</strong></span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-7 overflow-y-auto flex-1 space-y-5">
          {gateLoading ? (
            <div className="text-center py-14 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#594fb6] mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Checking subscription and payment status...</p>
            </div>
          ) : ineligible ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-amber-600" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">
                Premium is not available yet
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                {availability?.message || premiumUnavailableMessage(availability?.min_questions)}
              </p>
              <p className="text-xs text-slate-400 mt-3">
                All current questions stay free — keep practicing while we add new questions for your department.
              </p>
            </div>
          ) : blockedPayment ? (
            <div className="text-center py-8 space-y-3 bg-amber-50/60 rounded-2xl border border-amber-200/80 p-6">
              <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto text-amber-600 shadow-sm">
                <Clock className="w-8 h-8 animate-spin" />
              </div>
              <h4 className="text-xl font-bold text-slate-900">Payment Under Review</h4>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                You already have a payment receipt pending review by our finance team. Your Premium access will activate automatically within <strong>24–48 hours</strong> upon verification.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#594fb6] hover:bg-[#463c9b] text-white text-xs font-bold rounded-xl transition shadow-sm"
                >
                  Got It
                </button>
              </div>
            </div>
          ) : uploadStatus === "success" ? (
            <div className="text-center py-8 space-y-3 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 p-6">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto text-emerald-600 shadow-sm">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold text-slate-900">Payment Proof Submitted!</h4>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Thank you! Your receipt has been received and is pending verification. Our team will review and activate your Premium subscription within <strong>24–48 hours</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* 1. Plan Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    1. Choose Subscription Plan
                  </label>
                  <span className="text-[11px] text-gray-500 font-medium">
                    {plans.length > 0 ? `${plans.length} plans available` : "Loading plans..."}
                  </span>
                </div>

                {accountsLoading && plans.length === 0 ? (
                  <div className="p-4 bg-gray-50 rounded-xl flex items-center justify-center gap-2 text-xs text-gray-500">
                    <Loader2 className="w-4 h-4 animate-spin text-[#594fb6]" />
                    <span>Loading available plans...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {plans.map((p: any) => {
                      const isSelected = activePlan?.id === p.id;
                      const isRecommended = p.name?.toLowerCase().includes("premium");
                      const duration = Number(p.duration_days || 365);
                      const durationLabel =
                        duration >= 360 ? "1 Year" : duration >= 85 && duration <= 95 ? "90 Days" : `${duration} Days`;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPlanId(p.id)}
                          className={`relative p-3 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                            isSelected
                              ? "border-[#594fb6] bg-purple-50/40 shadow-sm ring-1 ring-[#594fb6]/30"
                              : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
                          }`}
                        >
                          {isRecommended && (
                            <span className="absolute -top-2 right-2.5 bg-[#594fb6] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                              Popular
                            </span>
                          )}
                          <div>
                            <div className="font-bold text-slate-900 text-xs sm:text-sm truncate capitalize">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{durationLabel}</div>
                          </div>
                          <div className="mt-2 pt-2 border-t border-slate-100 flex items-baseline gap-1">
                            <span className="text-base font-black text-[#594fb6]">{p.price}</span>
                            <span className="text-[10px] font-semibold text-slate-500">ETB</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Payment Instructions & Accounts */}
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block mb-2">
                  2. Transfer Payment
                </label>
                <div className="bg-purple-50/70 border border-purple-200/80 rounded-2xl p-4 space-y-3">
                  <p className="text-xs sm:text-sm text-purple-950 leading-relaxed">
                    Please transfer <strong>{activePlan ? `${activePlan.price} ETB` : "the designated fee"}</strong> for the <strong>{activePlan?.name || "selected"}</strong> plan to either account:
                  </p>

                  <div className="space-y-2">
                    {paymentAccounts.length > 0 ? (
                      paymentAccounts.map((acc: any) => (
                        <div
                          key={acc.id}
                          className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-purple-200/60 shadow-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-gray-900">{acc.bank_name || acc.name}</span>
                              <span className="text-[10px] font-semibold text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded-md uppercase">
                                {acc.account_type}
                              </span>
                            </div>
                            <div className="font-mono text-sm font-bold text-gray-900 mt-0.5">
                              {acc.account_number}
                            </div>
                            {acc.account_holder_name && (
                              <div className="text-[11px] text-gray-500 truncate">
                                Name: {acc.account_holder_name}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(acc.account_number, acc.id)}
                            className="p-2 hover:bg-purple-50 text-purple-700 rounded-lg transition shrink-0 border border-purple-100"
                            title="Copy Account Number"
                          >
                            {copiedAccountId === acc.id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      ))
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-purple-200/60 shadow-xs">
                          <div>
                            <div className="text-xs font-bold text-gray-900">Commercial Bank of Ethiopia (CBE)</div>
                            <div className="font-mono text-sm font-bold text-gray-900 mt-0.5">1000180359064</div>
                            <div className="text-[11px] text-gray-500">Name: Kebede Guta</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard("1000180359064", "cbe")}
                            className="p-2 hover:bg-purple-50 text-purple-700 rounded-lg transition shrink-0 border border-purple-100"
                          >
                            {copiedAccountId === "cbe" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-purple-200/60 shadow-xs">
                          <div>
                            <div className="text-xs font-bold text-gray-900">Telebirr</div>
                            <div className="font-mono text-sm font-bold text-gray-900 mt-0.5">0905180028</div>
                            <div className="text-[11px] text-gray-500">Name: Millon Isme</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard("0905180028", "telebirr")}
                            className="p-2 hover:bg-purple-50 text-purple-700 rounded-lg transition shrink-0 border border-purple-100"
                          >
                            {copiedAccountId === "telebirr" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Upload Payment Receipt */}
              <div>
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block mb-2">
                  3. Upload Payment Receipt
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                    previewUrl || selectedFile
                      ? "border-[#594fb6] bg-purple-50/20"
                      : "border-gray-300 hover:border-[#594fb6] hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*,application/pdf"
                    className="hidden"
                  />

                  {previewUrl ? (
                    <div className="space-y-3">
                      <OptimizedImage
                        src={previewUrl}
                        alt="Proof preview"
                        className="max-h-40 mx-auto rounded-xl shadow-md border border-gray-200"
                      />
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-xs font-bold text-[#594fb6]">Screenshot Selected</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFile(null);
                            setPreviewUrl(null);
                          }}
                          className="text-xs text-rose-500 hover:underline font-semibold"
                        >
                          Change
                        </button>
                      </div>
                    </div>
                  ) : selectedFile ? (
                    <div className="space-y-2 py-2">
                      <div className="font-bold text-gray-900 text-sm">{selectedFile.name}</div>
                      <div className="text-xs text-emerald-600 font-semibold">File ready to submit</div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                          setPreviewUrl(null);
                        }}
                        className="text-xs text-rose-500 hover:underline font-semibold"
                      >
                        Change File
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 py-2">
                      <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto text-[#594fb6]">
                        <Upload className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-gray-900">Click to upload transaction receipt</p>
                      <p className="text-[11px] text-gray-500">Supports PNG, JPG, WebP, or PDF up to 10MB</p>
                    </div>
                  )}
                </div>
              </div>

              {uploadStatus === "error" && (
                <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{uploadError || "Failed to upload. Please try again."}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="button"
                disabled={!selectedFile || isUploading || !activePlan}
                onClick={handleUploadProof}
                className="w-full py-3.5 px-5 bg-[#594fb6] hover:bg-[#463c9b] disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white rounded-xl font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading Receipt...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Submit for Verification — {activePlan ? `${activePlan.price} ETB` : ""}
                    </span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-gray-400">
                After submission, our finance team reviews and activates your account within 24–48 hours.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
