"use client";

import { useState, useEffect } from "react";
import {
  Copy,
  Check,
  Loader2,
  Building2,
  Smartphone,
  CreditCard,
  Banknote,
  AlertCircle,
  QrCode,
  ArrowRight,
  Info,
} from "lucide-react";
import { PaymentAccount, Plan } from "@/shared/lib/apiTypes";
import { paymentApi } from "@shared/lib/apiClient";
import OptimizedImage from "@/shared/components/OptimizedImage";

interface PaymentAccountDisplayProps {
  plan?: Plan | null;
  onAccountSelect?: (account: PaymentAccount) => void;
  selectedAccountId?: number;
  disabled?: boolean;
  onProceedToUpload?: () => void;
}

const DEFAULT_FALLBACK_ACCOUNTS: PaymentAccount[] = [
  {
    id: 1,
    name: "Commercial Bank of Ethiopia (CBE)",
    bank_name: "Commercial Bank of Ethiopia",
    account_number: "1000180359064",
    account_holder_name: "Kebede Guta",
    account_type: "bank",
    instructions: "Transfer the exact plan amount to this CBE account and upload your payment receipt.",
    is_active: true,
    sort_order: 1,
  },
  {
    id: 2,
    name: "Telebirr",
    bank_name: "Ethio Telecom",
    account_number: "0905180028",
    account_holder_name: "Millon Isme",
    account_type: "telebirr",
    instructions: "Send the exact plan amount to this Telebirr number and capture the SMS confirmation.",
    is_active: true,
    sort_order: 2,
  },
];

export default function PaymentAccountDisplay({
  plan,
  onAccountSelect,
  selectedAccountId,
  disabled = false,
  onProceedToUpload,
}: PaymentAccountDisplayProps) {
  const [accounts, setAccounts] = useState<PaymentAccount[]>(DEFAULT_FALLBACK_ACCOUNTS);
  const [instructionSteps, setInstructionSteps] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedAccountId, setCopiedAccountId] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadInstructionsAndAccounts() {
      try {
        setLoading(true);
        setError(null);

        if (plan?.id) {
          try {
            const res: any = await paymentApi.getPlanPaymentInstructions(plan.id);
            if (!mounted) return;
            const data = res?.data ?? res ?? {};
            const fetchedAccounts = Array.isArray(data.payment_accounts)
              ? data.payment_accounts
              : [];

            if (fetchedAccounts.length > 0) {
              setAccounts(fetchedAccounts);
            }

            // Instructions steps from backend
            const rawInst = data.instructions;
            if (rawInst) {
              if (typeof rawInst === "object" && !Array.isArray(rawInst)) {
                const steps = Object.entries(rawInst)
                  .sort(([a], [b]) => Number(a) - Number(b))
                  .map(([, text]) => String(text));
                setInstructionSteps(steps);
              } else if (Array.isArray(rawInst)) {
                setInstructionSteps(rawInst.map(String));
              } else if (typeof rawInst === "string") {
                setInstructionSteps([rawInst]);
              }
            }

            if (fetchedAccounts.length > 0) {
              return;
            }
          } catch (e) {
            console.warn("Failed to fetch plan instructions, falling back to accounts list:", e);
          }
        }

        // Fallback to general accounts list
        const data = await paymentApi.getPaymentAccounts();
        if (!mounted) return;
        if (data.accounts && data.accounts.length > 0) {
          setAccounts(data.accounts);
        } else {
          setAccounts(DEFAULT_FALLBACK_ACCOUNTS);
        }
      } catch (err) {
        if (!mounted) return;
        setAccounts(DEFAULT_FALLBACK_ACCOUNTS);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadInstructionsAndAccounts();

    return () => {
      mounted = false;
    };
  }, [plan?.id]);

  const copyToClipboard = async (text: string, accountId: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAccountId(accountId);
      setTimeout(() => setCopiedAccountId(null), 2000);
    } catch {
      // Clipboard write failed
    }
  };

  const getAccountIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "bank":
        return <Building2 className="w-5 h-5" />;
      case "telebirr":
        return <Smartphone className="w-5 h-5" />;
      case "mobile_money":
        return <CreditCard className="w-5 h-5" />;
      default:
        return <Banknote className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
        <p className="text-xs text-gray-500 font-medium">Loading payment accounts and instructions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
        <p className="text-red-700 text-sm font-medium">{error}</p>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="p-6 bg-gray-50 border border-gray-200 rounded-2xl text-center space-y-2">
        <p className="text-sm font-semibold text-gray-800">
          Manual Payment is temporarily unavailable.
        </p>
        <p className="text-xs text-gray-500">
          No active payment accounts are configured. Please try Chapa Payment or contact support.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Plan summary badge */}
      {plan && (
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#594fb6] bg-purple-100/60 px-2 py-0.5 rounded-full">
                Selected Plan
              </span>
              <h3 className="font-extrabold text-gray-900 text-base">{plan.name}</h3>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Access duration: <strong className="text-gray-700 font-semibold">{plan.duration_days} days</strong>
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-[#594fb6]">{plan.price}</span>
            <span className="text-sm font-bold text-gray-600 ml-1">ETB</span>
          </div>
        </div>
      )}

      {/* Backend instructions steps */}
      {instructionSteps.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#594fb6]" />
            Payment Steps
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {instructionSteps.map((stepText, idx) => (
              <div
                key={idx}
                className="bg-gray-50 border border-gray-200/80 rounded-xl p-3 flex items-start gap-2.5 text-xs text-gray-700"
              >
                <span className="w-5 h-5 rounded-full bg-[#594fb6] text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                  {idx + 1}
                </span>
                <span className="leading-snug">{stepText}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Account cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-gray-900">
            Available Payment Accounts
          </h3>
          <span className="text-xs text-gray-500">
            Transfer exact amount to any account below
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts
            .sort((a, b) => (Number(a.sort_order || 0) - Number(b.sort_order || 0)))
            .map((account) => {
              const isSelected = selectedAccountId === account.id;

              return (
                <div
                  key={account.id}
                  onClick={() => !disabled && onAccountSelect?.(account)}
                  className={`p-5 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                    isSelected
                      ? "border-[#594fb6] bg-purple-50/20 shadow-md ring-1 ring-[#594fb6]/30"
                      : "border-gray-200 bg-white hover:border-[#594fb6]/40 hover:shadow-sm"
                  } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#594fb6] flex items-center justify-center">
                          {getAccountIcon(account.account_type)}
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900 text-sm">{account.name}</h4>
                          <p className="text-xs text-gray-500">{account.bank_name}</p>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-[#594fb6] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-gray-100 text-xs">
                      <div>
                        <span className="text-gray-400 block text-[11px] uppercase font-semibold">Account Number</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-base font-bold text-gray-900 tracking-wider">
                            {account.account_number}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(account.account_number, account.id);
                            }}
                            className="p-1 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-800 transition"
                            title="Copy account number"
                          >
                            {copiedAccountId === account.id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="text-gray-400 block text-[11px] uppercase font-semibold">Account Holder</span>
                        <span className="font-semibold text-gray-800">
                          {account.account_holder_name}
                        </span>
                      </div>

                      {account.instructions && (
                        <p className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded-lg italic">
                          {account.instructions}
                        </p>
                      )}

                      {account.qr_code && (
                        <div className="pt-2 flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-gray-400" />
                          <span className="text-[11px] text-gray-500">QR Code available for scanning</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-end">
                    <span className="text-xs font-bold text-[#594fb6] flex items-center gap-1">
                      {isSelected ? "Selected" : "Select this account"}
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Next step prompt */}
      {onProceedToUpload && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onProceedToUpload}
            className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#4d43a8] hover:to-[#3f3594] text-white font-bold text-sm shadow-md shadow-[#594fb6]/20 transition-all flex items-center justify-center gap-2"
          >
            <span>I Have Made Payment — Upload Receipt</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
