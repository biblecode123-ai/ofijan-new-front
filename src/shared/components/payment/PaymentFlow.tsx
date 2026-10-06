"use client";

import { useState } from "react";
import { ArrowLeft, History, CreditCard, Clock, Loader2 } from "lucide-react";
import { Plan, PaymentAccount } from "@/shared/lib/apiTypes";
import { usePaymentUploadGate } from "@/shared/hooks/usePaymentUploadGate";
import PlanSelection from "./PlanSelection";
import PaymentAccountDisplay from "./PaymentAccountDisplay";
import PaymentProofSubmission from "./PaymentProofSubmission";
import PaymentHistory from "./PaymentHistory";

type Step = "plans" | "accounts" | "submission" | "history";

interface PaymentFlowProps {
  initialStep?: Step;
  onComplete?: () => void;
  showHistoryButton?: boolean;
}

export default function PaymentFlow({
  initialStep = "plans",
  onComplete,
  showHistoryButton = true,
}: PaymentFlowProps) {
  const [currentStep, setCurrentStep] = useState<Step>(initialStep);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<PaymentAccount | null>(null);
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);

  // A payment awaiting admin review blocks the whole wizard — no plan
  // selection, no new submission, no "New Payment" — until the admin
  // approves or rejects it.
  const { gateLoading, blockedPayment, checkGate } = usePaymentUploadGate();

  const handlePlanSelect = (plan: Plan) => {
    setSelectedPlan(plan);
    setCurrentStep("accounts");
  };

  const handleAccountSelect = (account: PaymentAccount) => {
    setSelectedAccount(account);
    setCurrentStep("submission");
  };

  const handleSubmissionSuccess = () => {
    setHistoryRefreshTrigger((prev) => prev + 1);
    setCurrentStep("history");
    onComplete?.();
    // The new submission is now pending review — re-check the gate so the
    // "New Payment" path is blocked immediately.
    checkGate();
  };

  const handleBack = () => {
    switch (currentStep) {
      case "accounts":
        setCurrentStep("plans");
        break;
      case "submission":
        setCurrentStep("accounts");
        break;
      case "history":
        setCurrentStep("plans");
        setSelectedPlan(null);
        setSelectedAccount(null);
        break;
      default:
        break;
    }
  };

  const handleViewHistory = () => {
    setCurrentStep("history");
  };

  const handleNewPayment = () => {
    if (blockedPayment) return; // wait for admin review before a new upload
    setSelectedPlan(null);
    setSelectedAccount(null);
    setCurrentStep("plans");
  };

  const renderStep = () => {
    switch (currentStep) {
      case "plans":
        return (
          <PlanSelection
            onPlanSelect={handlePlanSelect}
            selectedPlanId={selectedPlan?.id}
          />
        );
      case "accounts":
        return (
          <PaymentAccountDisplay
            onAccountSelect={handleAccountSelect}
            selectedAccountId={selectedAccount?.id}
          />
        );
      case "submission":
        return (
          <PaymentProofSubmission
            selectedPlan={selectedPlan}
            selectedAccount={selectedAccount}
            onSuccess={handleSubmissionSuccess}
            onCancel={handleBack}
          />
        );
      case "history":
        return (
          <PaymentHistory refreshTrigger={historyRefreshTrigger} />
        );
      default:
        return null;
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case "plans":
        return "Select a Plan";
      case "accounts":
        return "Choose Payment Method";
      case "submission":
        return "Submit Payment Proof";
      case "history":
        return "Payment History";
      default:
        return "";
    }
  };

  const getStepNumber = () => {
    switch (currentStep) {
      case "plans":
        return 1;
      case "accounts":
        return 2;
      case "submission":
        return 3;
      case "history":
        return null;
      default:
        return null;
    }
  };

  if (gateLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // The gate blocks plan/submission steps, but the user may still view their
  // payment history while waiting for review.
  if (blockedPayment && currentStep !== "history") {
    const amount =
      blockedPayment.amount != null ? `${blockedPayment.amount} ETB` : "your payment";
    const date = (() => {
      const raw = blockedPayment.created_at;
      if (!raw) return null;
      const d = new Date(raw);
      return Number.isNaN(d.getTime())
        ? null
        : d.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
    })();

    return (
      <div className="w-full max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-amber-200 p-8 sm:p-12 text-center">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Awaiting Review</h1>
          <p className="text-gray-600 max-w-lg mx-auto mb-4">
            You already have {amount}
            {date ? ` · submitted on ${date}` : ""} pending admin verification. You can start a
            new payment or re-upload your receipt only after the admin approves or rejects
            your current payment.
          </p>
          <button
            onClick={handleViewHistory}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
          >
            <History className="w-4 h-4" />
            View Status / History
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          {currentStep !== "plans" && currentStep !== "history" && (
            <button
              onClick={handleBack}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>
          )}
          {showHistoryButton && currentStep !== "history" && (
            <button
              onClick={handleViewHistory}
              className="flex items-center gap-2 text-primary hover:text-primary-dark transition"
            >
              <History className="w-5 h-5" />
              View History
            </button>
          )}
          {currentStep === "history" && !blockedPayment && (
            <button
              onClick={handleNewPayment}
              className="flex items-center gap-2 text-primary hover:text-primary-dark transition"
            >
              <CreditCard className="w-5 h-5" />
              New Payment
            </button>
          )}
        </div>

        {/* Progress Steps */}
        {getStepNumber() && (
          <div className="flex items-center gap-2 mb-2">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step === getStepNumber()
                      ? "bg-primary text-white"
                      : step < getStepNumber()!
                      ? "bg-green-500 text-white"
                      : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {step < getStepNumber()! ? "✓" : step}
                </div>
                {step < 3 && (
                  <div
                    className={`w-16 h-1 mx-2 ${
                      step < getStepNumber()! ? "bg-green-500" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        <h1 className="text-3xl font-bold text-gray-900">{getStepTitle()}</h1>
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        {renderStep()}
      </div>

      {/* Footer Info */}
      {currentStep !== "history" && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> After submitting your payment proof, our team will review it
            within 24-48 hours. You will receive a notification once your payment is approved.
          </p>
        </div>
      )}
    </div>
  );
}
