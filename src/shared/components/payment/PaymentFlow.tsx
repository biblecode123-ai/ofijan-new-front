"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  History,
  CreditCard,
  Clock,
  Loader2,
  AlertCircle,
  Building2,
  RefreshCw,
} from "lucide-react";
import { Plan, PaymentAccount } from "@/shared/lib/apiTypes";
import { paymentApi, paymentAPI } from "@shared/lib/apiClient";
import { usePaymentUploadGate } from "@/shared/hooks/usePaymentUploadGate";
import { useAuth } from "@/shared/contexts/AuthContext";
import { toast } from "sonner";
import PaymentMethodSelector, { PaymentMethodType, CHAPA_PAYMENT_ENABLED } from "./PaymentMethodSelector";
import PlanSelection from "./PlanSelection";
import PaymentAccountDisplay from "./PaymentAccountDisplay";
import PaymentProofSubmission from "./PaymentProofSubmission";
import PaymentHistory from "./PaymentHistory";

export type Step =
  | "method"
  | "plans"
  | "instructions"
  | "submission"
  | "history"
  | "chapa_error";

interface PaymentFlowProps {
  initialStep?: Step;
  initialMethod?: PaymentMethodType | null;
  initialPlan?: Plan | null;
  onComplete?: () => void;
  showHistoryButton?: boolean;
  onCancel?: () => void;
  departmentName?: string;
}

export default function PaymentFlow({
  initialStep = "plans",
  initialMethod = null,
  initialPlan = null,
  onComplete,
  showHistoryButton = true,
  onCancel,
  departmentName,
}: PaymentFlowProps) {
  const { isLoggedIn, user } = useAuth();
  const [currentStep, setCurrentStep] = useState<Step>(initialStep);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType | null>(
    initialMethod || (!CHAPA_PAYMENT_ENABLED ? "manual" : null)
  );
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(initialPlan);
  const [selectedAccount, setSelectedAccount] = useState<PaymentAccount | null>(null);
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);

  // Chapa initiation state
  const [chapaLoading, setChapaLoading] = useState(false);
  const [chapaError, setChapaError] = useState<string | null>(null);

  // Gate check: active pending payment blocks duplicate upload
  const { gateLoading, blockedPayment, checkGate } = usePaymentUploadGate(isLoggedIn);

  const initiateChapaForPlan = async (plan: Plan) => {
    if (!isLoggedIn) {
      toast.info("Please log in to purchase via Chapa.");
      return;
    }

    if (!user?.department_id) {
      toast.error("Please select your department in your profile before subscribing.");
      return;
    }

    try {
      setChapaLoading(true);
      const res = await paymentAPI.initiateChapa(plan.id);

      if (res?.success && res?.data?.checkout_url) {
        toast.success("Redirecting to secure Chapa checkout...");
        window.location.href = res.data.checkout_url;
      } else if (res?.data?.requires_verification && res?.data?.tx_ref) {
        // An earlier checkout's outcome is unknown. Confirm it before any new
        // charge is created instead of showing a generic failure.
        toast.info("Checking your previous Chapa payment...");
        window.location.href = `/payment/result?tx_ref=${encodeURIComponent(res.data.tx_ref)}`;
      } else {
        setChapaError(res?.message || "Failed to initialize Chapa payment gateway. You can choose Manual Payment instead.");
        setCurrentStep("chapa_error");
      }
    } catch (err: any) {
      setChapaError(err?.message || "Chapa payment gateway encountered an error. You can choose Manual Payment instead.");
      setCurrentStep("chapa_error");
    } finally {
      setChapaLoading(false);
    }
  };

  // Method selection handler
  const handleMethodSelect = (method: PaymentMethodType) => {
    if (!CHAPA_PAYMENT_ENABLED && method === "chapa") {
      toast.info("Chapa online checkout is temporarily undergoing maintenance. Please use Manual Payment.");
      setSelectedMethod("manual");
      if (selectedPlan) {
        setCurrentStep("instructions");
      }
      return;
    }

    setSelectedMethod(method);
    setChapaError(null);

    if (selectedPlan) {
      if (method === "chapa") {
        initiateChapaForPlan(selectedPlan);
      } else {
        setCurrentStep("instructions");
      }
    } else {
      setCurrentStep("plans");
    }
  };

  // Plan selection handler
  const handlePlanSelect = async (plan: Plan) => {
    setSelectedPlan(plan);
    setChapaError(null);

    if (!CHAPA_PAYMENT_ENABLED || selectedMethod === "manual") {
      setSelectedMethod("manual");
      setCurrentStep("instructions");
    } else if (selectedMethod === "chapa") {
      initiateChapaForPlan(plan);
    } else {
      // Prompt user to choose between Manual Payment or Chapa for this plan
      setCurrentStep("method");
    }
  };

  const handleAccountSelect = (account: PaymentAccount) => {
    setSelectedAccount(account);
    setCurrentStep("submission");
  };

  const handleProceedToUpload = () => {
    setCurrentStep("submission");
  };

  const handleSubmissionSuccess = () => {
    setHistoryRefreshTrigger((prev) => prev + 1);
    checkGate();
    onComplete?.();
  };

  const handleSwitchToManual = () => {
    setSelectedMethod("manual");
    setChapaError(null);
    if (selectedPlan) {
      setCurrentStep("instructions");
    } else {
      setCurrentStep("plans");
    }
  };

  const handleBack = () => {
    switch (currentStep) {
      case "plans":
        if (selectedMethod) {
          setCurrentStep("method");
        } else {
          onCancel?.();
        }
        break;
      case "method":
        if (selectedPlan) {
          setCurrentStep("plans");
        } else {
          onCancel?.();
        }
        break;
      case "instructions":
        if (selectedPlan) {
          setCurrentStep("method");
        } else {
          setCurrentStep("plans");
        }
        break;
      case "submission":
        setCurrentStep("instructions");
        break;
      case "chapa_error":
        if (selectedPlan) {
          setCurrentStep("method");
        } else {
          setCurrentStep("plans");
        }
        break;
      case "history":
        setCurrentStep(initialStep);
        setSelectedPlan(null);
        setSelectedAccount(null);
        break;
      default:
        onCancel?.();
        break;
    }
  };

  const handleViewHistory = () => {
    setCurrentStep("history");
  };

  const handleNewPayment = () => {
    if (blockedPayment) return;
    setSelectedPlan(null);
    setSelectedAccount(null);
    setSelectedMethod(null);
    setCurrentStep("method");
  };

  if (gateLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
        <p className="text-xs text-gray-500 font-medium">Checking subscription and payment status...</p>
      </div>
    );
  }

  // Active pending payment banner
  if (blockedPayment && currentStep !== "history") {
    const isChapa = blockedPayment.payment_flow === "chapa_gateway";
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

    if (isChapa) {
      return (
        <div className="w-full max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-sm border border-purple-200 p-8 sm:p-12 text-center space-y-4">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto text-[#594fb6]">
              <Clock className="w-8 h-8 animate-spin" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Chapa Payment Processing</h1>
            <p className="text-gray-600 max-w-lg mx-auto text-sm leading-relaxed">
              Your payment was initiated through Chapa. We are waiting for payment confirmation. Once Chapa confirms your payment, your Premium subscription will activate automatically. You do not need to upload a receipt or wait for administrator approval.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <button
                type="button"
                onClick={handleViewHistory}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#594fb6] hover:bg-[#463c9b] text-white rounded-xl font-bold text-sm shadow-md transition"
              >
                <History className="w-4 h-4" />
                <span>Check Status</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-amber-200 p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto text-amber-600">
            <Clock className="w-8 h-8 animate-spin" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Under Review</h1>
          <p className="text-gray-600 max-w-lg mx-auto text-sm leading-relaxed">
            You already have <strong>{amount}</strong>
            {date ? ` submitted on ${date}` : ""} pending administrator verification. Our finance team reviews submitted receipts within <strong>24–48 hours</strong>.
          </p>
          <p className="text-xs text-gray-500">
            Premium access will activate automatically upon approval. You do not need to create another payment request while your receipt is pending.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={handleViewHistory}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#594fb6] hover:bg-[#463c9b] text-white rounded-xl font-bold text-sm shadow-md transition"
            >
              <History className="w-4 h-4" />
              <span>View Status / History</span>
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-5 py-2.5 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl font-bold text-sm transition"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const renderStep = () => {
    switch (currentStep) {
      case "method":
        return (
          <PaymentMethodSelector
            onSelectMethod={handleMethodSelect}
            selectedMethod={selectedMethod}
            selectedPlan={selectedPlan}
            onBackToPlans={() => setCurrentStep("plans")}
          />
        );

      case "plans":
        return (
          <div className="space-y-4">
            {selectedMethod && (
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <span className="text-xs font-semibold text-gray-500">
                  Chosen Method:{" "}
                  <strong className="text-gray-900 capitalize">
                    {selectedMethod === "manual" ? "Manual Payment" : "Chapa Payment"}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMethod(null);
                    setCurrentStep("method");
                  }}
                  className="text-xs text-[#594fb6] hover:underline font-bold"
                >
                  Change Method
                </button>
              </div>
            )}

            {chapaLoading && (
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-[#594fb6]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connecting to secure Chapa checkout...</span>
              </div>
            )}

            <PlanSelection
              onPlanSelect={handlePlanSelect}
              selectedPlanId={selectedPlan?.id}
              disabled={chapaLoading}
              departmentName={departmentName}
              selectedMethod={selectedMethod}
            />
          </div>
        );

      case "instructions":
        return (
          <PaymentAccountDisplay
            plan={selectedPlan}
            onAccountSelect={handleAccountSelect}
            selectedAccountId={selectedAccount?.id}
            onProceedToUpload={handleProceedToUpload}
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

      case "chapa_error":
        return (
          <div className="p-8 text-center space-y-4 bg-red-50/50 rounded-2xl border border-red-200">
            <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">
              Chapa Initialization Failed
            </h3>
            <p className="text-sm text-gray-700 max-w-md mx-auto leading-relaxed">
              {chapaError ||
                "The online Chapa gateway is currently unavailable or could not process the payment request."}
            </p>
            <div className="p-4 bg-white rounded-xl border border-gray-200 max-w-md mx-auto text-xs text-left space-y-2 text-gray-600 shadow-sm">
              <p className="font-semibold text-gray-900">
                You can complete your upgrade easily with Manual Payment:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Transfer directly via Telebirr or Commercial Bank of Ethiopia (CBE)</li>
                <li>Upload your screenshot receipt</li>
                <li>Our team verifies payments within 24–48 hours</li>
              </ul>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={handleSwitchToManual}
                className="py-3 px-6 bg-[#594fb6] hover:bg-[#463c9b] text-white rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
              >
                <Building2 className="w-4 h-4" />
                <span>Switch to Manual Payment</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep("method")}
                className="py-3 px-6 border border-gray-300 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition"
              >
                Choose Another Method
              </button>
            </div>
          </div>
        );

      case "history":
        return <PaymentHistory refreshTrigger={historyRefreshTrigger} />;

      default:
        return null;
    }
  };

  const getStepNumber = () => {
    switch (currentStep) {
      case "method":
        return 1;
      case "plans":
        return 2;
      case "instructions":
        return 3;
      case "submission":
        return 4;
      default:
        return null;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Header Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          {currentStep !== "method" && currentStep !== "history" && (
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-600 hover:text-gray-900 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}

          {currentStep === "method" && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-500 hover:text-gray-700 transition"
            >
              <span>Cancel</span>
            </button>
          )}

          <div className="ml-auto flex items-center gap-3">
            {showHistoryButton && currentStep !== "history" && (
              <button
                type="button"
                onClick={handleViewHistory}
                className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#594fb6] hover:text-[#463c9b] transition"
              >
                <History className="w-4 h-4" />
                <span>Payment History</span>
              </button>
            )}

            {currentStep === "history" && !blockedPayment && (
              <button
                type="button"
                onClick={handleNewPayment}
                className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#594fb6] hover:text-[#463c9b] transition"
              >
                <CreditCard className="w-4 h-4" />
                <span>New Payment</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress indicator */}
        {getStepNumber() !== null && selectedMethod === "manual" && (
          <div className="flex items-center gap-2 mb-4">
            {[1, 2, 3, 4].map((step) => {
              const current = getStepNumber() || 1;
              const isPast = step < current;
              const isCurrent = step === current;

              return (
                <div key={step} className="flex items-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isCurrent
                        ? "bg-[#594fb6] text-white shadow-sm"
                        : isPast
                        ? "bg-emerald-500 text-white"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {isPast ? "✓" : step}
                  </div>
                  {step < 4 && (
                    <div
                      className={`w-8 sm:w-16 h-1 mx-1.5 rounded-full ${
                        isPast ? "bg-emerald-500" : "bg-gray-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main card body */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-200/80 p-5 sm:p-8">
        {renderStep()}
      </div>

      {/* Global verification note */}
      {currentStep !== "history" && selectedMethod !== "chapa" && !blockedPayment && (
        <div className="mt-5 p-4 bg-purple-50/60 border border-purple-100 rounded-2xl flex items-start gap-3 text-xs sm:text-sm text-purple-900">
          <Clock className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Note:</strong> After submitting your payment proof, our team will review it within <strong>24–48 hours</strong>. You will receive a notification once your payment is approved.
          </p>
        </div>
      )}
    </div>
  );
}
