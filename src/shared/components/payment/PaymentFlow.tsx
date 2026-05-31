"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, History, CreditCard } from "lucide-react";
import { Plan, PaymentAccount } from "@/shared/lib/apiTypes";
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
          {currentStep === "history" && (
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
