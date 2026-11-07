"use client";

import { useState } from "react";
import Link from "next/link";
import { Upload, X, Check, AlertCircle, Clock, Loader2, Calendar, Lock } from "lucide-react";
import OptimizedImage from "@/shared/components/OptimizedImage";
import { Plan, PaymentAccount } from "@/shared/lib/apiTypes";
import { paymentApi } from "@shared/lib/apiClient";
import { usePaymentUploadGate } from "@/shared/hooks/usePaymentUploadGate";
import { useAuth } from "@/shared/contexts/AuthContext";

interface PaymentProofSubmissionProps {
  selectedPlan: Plan | null;
  selectedAccount: PaymentAccount | null;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function PaymentProofSubmission({
  selectedPlan,
  selectedAccount,
  onSuccess,
  onCancel,
}: PaymentProofSubmissionProps) {
  const { isLoggedIn } = useAuth();
  const [formData, setFormData] = useState({
    amount: selectedPlan?.price ? String(selectedPlan.price) : "",
    transactionId: "",
    paymentMethod: selectedAccount?.name
      ? selectedAccount.name
      : selectedAccount?.account_type === "telebirr"
      ? "Telebirr"
      : selectedAccount?.account_type === "bank"
      ? "Bank Transfer"
      : selectedAccount?.account_type === "mobile_money"
      ? "Mobile Money"
      : "",
    paymentDate: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<any | null>(null);

  // A payment awaiting admin review blocks new uploads
  const { gateLoading, blockedPayment, checkGate, setBlocked } =
    usePaymentUploadGate(isLoggedIn);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("Please upload an image file (JPG, JPEG, PNG, or WebP).");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB.");
        return;
      }

      setScreenshot(file);
      setPreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleRemoveFile = () => {
    setScreenshot(null);
    setPreview(null);
  };

  const handleRequireLogin = () => {
    if (selectedPlan?.id) {
      try {
        sessionStorage.setItem("ofijan:selected_plan_id", String(selectedPlan.id));
      } catch {
        /* storage unavailable */
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoggedIn) {
      handleRequireLogin();
      setError("Please log in to submit your payment proof.");
      return;
    }

    if (!selectedPlan) {
      setError("Please select a subscription plan.");
      return;
    }

    if (!screenshot) {
      setError("Please upload a payment screenshot.");
      return;
    }

    if (!formData.amount.trim()) {
      setError("Please enter the payment amount.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const submitFormData = new FormData();
      submitFormData.append("plan_id", selectedPlan.id.toString());
      submitFormData.append("amount", formData.amount.trim());
      submitFormData.append("screenshot", screenshot);

      if (selectedAccount?.id) {
        submitFormData.append("payment_account_id", selectedAccount.id.toString());
      }
      if (formData.transactionId.trim()) {
        submitFormData.append("transaction_id", formData.transactionId.trim());
      }
      if (formData.paymentMethod.trim()) {
        submitFormData.append("payment_method", formData.paymentMethod.trim());
      }
      if (formData.paymentDate) {
        submitFormData.append("payment_date", formData.paymentDate);
      }
      if (formData.notes.trim()) {
        submitFormData.append("notes", formData.notes.trim());
      }

      const response = await paymentApi.submitPaymentProof(submitFormData);

      if (response?.success || response?.payment || response?.data) {
        const paymentRecord = response?.payment || response?.data?.payment || response;
        setSubmittedData(paymentRecord);
        checkGate();
        onSuccess?.();
      } else {
        setError(response?.message || "Failed to submit payment proof.");
      }
    } catch (err: any) {
      if (err?.status === 401 || err?.message?.toLowerCase().includes("unauthenticated")) {
        setError("Your session has expired. Please log in again to submit your payment proof.");
      } else if (err?.status === 409) {
        // Backend rejected duplicate: payment is already pending review
        setBlocked({ status: "pending", amount: formData.amount });
        checkGate();
        setError("You already have a payment awaiting review. Please wait for the admin to approve or reject it.");
      } else if (err?.errors) {
        const errorMessages = Object.values(err.errors).flat();
        setError(errorMessages.join(", "));
      } else if (err?.message) {
        setError(err.message);
      } else {
        setError("Failed to submit payment proof. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };


  if (!isLoggedIn) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto text-[#594fb6]">
          <Lock className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">Sign In to Complete Payment</h3>
        <p className="text-sm text-gray-600 max-w-md mx-auto">
          Please log in or create an account so we can link your payment receipt to your profile and activate your subscription upon approval.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/login"
            onClick={handleRequireLogin}
            className="py-3 px-6 bg-[#594fb6] hover:bg-[#463c9b] text-white rounded-xl font-bold text-sm shadow-md transition"
          >
            Log In to Continue
          </Link>
          <Link
            href="/register"
            onClick={handleRequireLogin}
            className="py-3 px-6 border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-xl font-bold text-sm transition"
          >
            Create Free Account
          </Link>
        </div>
      </div>
    );
  }

  if (gateLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
        <p className="text-xs text-gray-500 font-medium">Checking pending payment status...</p>
      </div>
    );
  }

  if (blockedPayment) {
    const isChapa = blockedPayment.payment_flow === "chapa_gateway";
    const amount =
      blockedPayment.amount != null ? `${blockedPayment.amount} ETB` : "your payment";

    if (isChapa) {
      return (
        <div className="p-8 text-center space-y-3 bg-purple-50/50 rounded-2xl border border-purple-200">
          <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto text-[#594fb6]">
            <Clock className="w-7 h-7 animate-spin" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">Chapa Payment Processing</h3>
          <p className="text-sm text-gray-700 max-w-md mx-auto leading-relaxed">
            Your payment was initiated through Chapa. We are waiting for confirmation. Your Premium subscription will activate automatically upon successful verification.
          </p>
        </div>
      );
    }

    return (
      <div className="p-8 text-center space-y-3 bg-amber-50/50 rounded-2xl border border-amber-200">
        <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto text-amber-700">
          <Clock className="w-7 h-7 animate-spin" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">Payment Under Review</h3>
        <p className="text-sm text-gray-700 max-w-md mx-auto leading-relaxed">
          You already have <strong>{amount}</strong> awaiting administrator verification. Review usually takes 24–48 hours. Access will activate automatically upon approval.
        </p>
        <p className="text-xs text-gray-500">
          You do not need to submit another receipt while your current payment is being reviewed.
        </p>
      </div>
    );
  }

  if (submittedData) {
    return (
      <div className="p-8 text-center space-y-4 bg-emerald-50/50 rounded-2xl border border-emerald-200">
        <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
          <Check className="w-7 h-7" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900">Payment Proof Submitted!</h3>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider">
          <Clock className="w-3.5 h-3.5" />
          Status: Pending Verification
        </div>
        <p className="text-sm text-gray-700 max-w-md mx-auto leading-relaxed">
          Our finance team will review your payment within <strong>24–48 hours</strong>. You will receive a notification once your payment is approved.
        </p>
        <div className="p-4 bg-white rounded-xl border border-gray-100 max-w-xs mx-auto text-xs text-left space-y-1 text-gray-600 shadow-sm">
          <div>Plan: <strong className="text-gray-900">{selectedPlan?.name}</strong></div>
          <div>Amount: <strong className="text-gray-900">{formData.amount} ETB</strong></div>
          {formData.transactionId && (
            <div>Ref: <strong className="text-gray-900 font-mono">{formData.transactionId}</strong></div>
          )}
        </div>
        <p className="text-xs text-gray-500">
          Premium access will be activated immediately following admin confirmation.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
          Submit Payment Proof
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Upload your payment screenshot or transfer receipt so our finance team can verify and activate your subscription.
        </p>
      </div>

      {/* Selected Plan & Account Summary */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-2xl p-4 space-y-2 text-xs sm:text-sm shadow-sm">
        <div className="flex justify-between items-center">
          <span className="text-gray-600 font-medium">Selected Plan:</span>
          <span className="font-bold text-gray-900">{selectedPlan?.name}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600 font-medium">Plan Price:</span>
          <span className="font-bold text-[#594fb6]">{selectedPlan?.price} ETB</span>
        </div>
        {selectedAccount && (
          <>
            <div className="flex justify-between items-center pt-1 border-t border-purple-200/60">
              <span className="text-gray-600 font-medium">Account Name:</span>
              <span className="font-semibold text-gray-900">{selectedAccount.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-medium">Account Number:</span>
              <span className="font-mono font-bold text-gray-900">{selectedAccount.account_number}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-medium">Account Holder:</span>
              <span className="font-semibold text-gray-900">{selectedAccount.account_holder_name}</span>
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs sm:text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Amount */}
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">
            Amount Paid (ETB) *
          </label>
          <input
            type="number"
            step="any"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm font-medium"
            placeholder={selectedPlan?.price ? `${selectedPlan.price} ETB` : "e.g. 500"}
            required
          />
        </div>

        {/* Transaction ID */}
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">
            Transaction ID / Reference (Optional)
          </label>
          <input
            type="text"
            value={formData.transactionId}
            onChange={(e) => setFormData({ ...formData, transactionId: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm font-mono"
            placeholder="e.g. TXN123456789 or bank reference number"
          />
          <p className="text-[11px] text-gray-500 mt-1">Found on your SMS confirmation or transfer receipt.</p>
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">
            Payment Method
          </label>
          <input
            type="text"
            value={formData.paymentMethod}
            onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm"
            placeholder="e.g. Telebirr, Commercial Bank of Ethiopia (CBE), CBE Birr"
          />
        </div>

        {/* Payment Date */}
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">
            Payment Date (Optional)
          </label>
          <div className="relative">
            <input
              type="date"
              max={new Date().toISOString().split("T")[0]}
              value={formData.paymentDate}
              onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm"
            />
          </div>
        </div>

        {/* Screenshot Upload */}
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">
            Payment Screenshot / Receipt *
          </label>
          {!preview ? (
            <div className="border-2 border-dashed border-gray-300 rounded-2xl p-6 sm:p-8 text-center hover:border-[#594fb6] transition-colors bg-gray-50/50">
              <input
                type="file"
                id="screenshot"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="screenshot" className="cursor-pointer flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-purple-100 text-[#594fb6] flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-gray-700 mb-1">
                  Click to upload receipt screenshot
                </p>
                <p className="text-xs text-gray-500">
                  JPG, JPEG, PNG, or WebP (max 10MB)
                </p>
              </label>
            </div>
          ) : (
            <div className="relative rounded-2xl overflow-hidden border border-gray-300 bg-gray-50 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Payment screenshot preview"
                className="w-full max-h-64 object-contain rounded-xl"
              />
              <button
                type="button"
                onClick={handleRemoveFile}
                className="absolute top-4 right-4 p-2 bg-white/90 hover:bg-white text-gray-700 rounded-full shadow-md transition"
                title="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Notes (Optional) */}
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1">
            Notes (Optional)
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm resize-none"
            rows={2}
            placeholder="Add any additional details about your transfer..."
          />
        </div>

        {/* Mandatory Review Notice */}
        <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl">
          <p className="text-xs sm:text-sm text-amber-900 leading-relaxed font-medium">
            <strong>Notice:</strong> After submitting your payment proof, our team will review it within <strong>24–48 hours</strong>. You will receive a notification once your payment is approved.
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading || !screenshot}
            className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#4d43a8] hover:to-[#3f3594] text-white font-bold text-sm shadow-md shadow-[#594fb6]/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Proof...</span>
              </>
            ) : (
              "Submit Payment Proof"
            )}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="py-3 px-5 border border-gray-300 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition"
            >
              Back
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
