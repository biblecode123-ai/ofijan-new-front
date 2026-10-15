"use client";

import { useState } from "react";
import { Upload, X, Check, AlertCircle, Clock, Loader2 } from "lucide-react";
import OptimizedImage from "@/shared/components/OptimizedImage";
import { Plan, PaymentAccount } from "@/shared/lib/apiTypes";
import { paymentApi } from "@shared/lib/apiClient";
import { usePaymentUploadGate } from "@/shared/hooks/usePaymentUploadGate";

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
  const [formData, setFormData] = useState({
    amount: selectedPlan?.price || "",
    transactionId: "",
    paymentMethod: selectedAccount?.account_type === "telebirr" ? "Telebirr"
      : selectedAccount?.account_type === "bank" ? "Bank Transfer"
      : selectedAccount?.account_type === "mobile_money" ? "Mobile Money"
      : "",
    notes: "",
  });
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // A payment awaiting admin review blocks new uploads — the student must
  // wait for the admin to approve or reject it before uploading again.
  const { gateLoading, blockedPayment, checkGate, setBlocked } =
    usePaymentUploadGate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("Please upload an image file (JPG, JPEG, or PNG).");
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        setError("File size must be less than 4MB.");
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPlan || !selectedAccount) {
      setError("Please select a plan and payment account.");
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
      submitFormData.append("amount", formData.amount);
      submitFormData.append("screenshot", screenshot);
      // NOTE: payment_account_id is intentionally omitted — it is not part of
      // the /payments/submit-proof backend contract and causes a 500 error.
      if (formData.transactionId.trim()) {
        submitFormData.append("transaction_id", formData.transactionId.trim());
      }
      if (formData.paymentMethod) {
        submitFormData.append("payment_method", formData.paymentMethod);
      }
      if (formData.notes) {
        submitFormData.append("notes", formData.notes);
      }

      const response = await paymentApi.submitPaymentProof(submitFormData);

      if (response.success) {
        setSuccess(true);
        setTimeout(() => {
          onSuccess?.();
        }, 2000);
      } else {
        setError(response.message || "Failed to submit payment proof.");
      }
    } catch (err: any) {
      if (err?.status === 409) {
        // Backend rejected the duplicate: a payment is already pending review.
        setBlocked({ status: "pending" });
        // Bump the seq guard so a stale in-flight gate check (issued before
        // this submission) can't clear the block with outdated "allowed" data.
        checkGate();
        setError("You already have a payment awaiting review. Please wait for the admin to approve or reject it.");
      } else if (err.errors) {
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

  if (gateLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (blockedPayment) {
    const amount =
      blockedPayment.amount != null ? `${blockedPayment.amount} ETB` : "your payment";
    return (
      <div className="p-8 text-center">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Clock className="w-8 h-8 text-amber-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Payment Awaiting Review</h3>
        <p className="text-gray-600 mb-4">
          You already have {amount} pending admin verification. You can only submit a new
          receipt after the admin approves or rejects your current payment.
        </p>
        <p className="text-sm text-gray-500">
          You will be notified once your payment is reviewed.
        </p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Payment Proof Submitted!</h3>
        <p className="text-gray-600 mb-4">
          Your payment proof has been submitted successfully and is pending review.
        </p>
        <p className="text-sm text-gray-500">You will be notified once your payment is approved.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Submit Payment Proof</h2>
        <p className="text-gray-600">
          Upload a screenshot of your payment. The admin will review and verify it manually.
        </p>
      </div>

      {/* Selected Plan & Account Summary */}
      <div className="bg-gray-50 rounded-lg p-4 space-y-2">
        <div className="flex justify-between">
          <span className="text-sm text-gray-500">Selected Plan:</span>
          <span className="text-sm font-medium text-gray-900">{selectedPlan?.name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-gray-500">Payment To:</span>
          <span className="text-sm font-medium text-gray-900">{selectedAccount?.account_holder_name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-gray-500">Account Number:</span>
          <span className="text-sm font-medium text-gray-900">{selectedAccount?.account_number}</span>
        </div>
        {selectedAccount?.bank_name && (
          <div className="flex justify-between">
            <span className="text-sm text-gray-500">Bank:</span>
            <span className="text-sm font-medium text-gray-900">{selectedAccount.bank_name}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Amount (ETB) *
          </label>
          <input
            type="text"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder={selectedPlan?.price ? `${selectedPlan.price} ETB` : "e.g. 200.00"}
            required
          />
        </div>

        {/* Transaction ID */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Transaction ID (Optional)
          </label>
          <input
            type="text"
            value={formData.transactionId}
            onChange={(e) => setFormData({ ...formData, transactionId: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="e.g. TXN123456789 or your reference number"
          />
          <p className="text-xs text-gray-500 mt-1">Found on your payment receipt or SMS notification</p>
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Payment Method (Optional)
          </label>
          <select
            value={formData.paymentMethod}
            onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">Select payment method</option>
            <option value="Telebirr">Telebirr</option>
            <option value="CBE Birr">CBE Birr</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Mobile Money">Mobile Money</option>
            <option value="Manual">Other / Manual</option>
          </select>
        </div>

        {/* Screenshot Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Payment Screenshot *
          </label>
          {!preview ? (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors">
              <input
                type="file"
                id="screenshot"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="screenshot"
                className="cursor-pointer flex flex-col items-center"
              >
                <Upload className="w-12 h-12 text-gray-400 mb-3" />
                <p className="text-sm text-gray-600 mb-1">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-gray-500">
                  JPG, JPEG, or PNG (max 4MB)
                </p>
              </label>
            </div>
          ) : (
            <div className="relative">
              <OptimizedImage
                src={preview}
                alt="Payment screenshot preview"
                className="w-full max-h-64 object-contain rounded-lg border border-gray-300"
              />
              <button
                type="button"
                onClick={handleRemoveFile}
                className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition"
              >
                <X className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          )}
        </div>

        {/* Notes (Optional) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes (Optional)
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            rows={3}
            placeholder="Add any additional information about your payment..."
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit Payment Proof"
            )}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
