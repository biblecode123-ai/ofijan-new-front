"use client";

import { useState, useEffect } from "react";
import { Copy, Check, Loader2, Building2, Smartphone, CreditCard, Banknote } from "lucide-react";
import { PaymentAccount } from "@/shared/lib/apiTypes";
import { paymentApi } from "@shared/lib/apiClient";

interface PaymentAccountDisplayProps {
  onAccountSelect?: (account: PaymentAccount) => void;
  selectedAccountId?: number;
  disabled?: boolean;
}

export default function PaymentAccountDisplay({
  onAccountSelect,
  selectedAccountId,
  disabled = false,
}: PaymentAccountDisplayProps) {
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedAccountId, setCopiedAccountId] = useState<number | null>(null);

  useEffect(() => {
    async function loadAccounts() {
      try {
        setLoading(true);
        const data = await paymentApi.getPaymentAccounts();
        setAccounts(data.accounts || []);
        setError(null);
      } catch (err) {
        setError("Failed to load payment accounts. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadAccounts();
  }, []);

  const copyToClipboard = async (text: string, accountId: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAccountId(accountId);
      setTimeout(() => setCopiedAccountId(null), 2000);
    } catch (err) {
      // Clipboard write failed - silently ignore
    }
  };

  const getAccountIcon = (type: string) => {
    switch (type) {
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
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-600 text-sm">{error}</p>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-gray-600 text-sm">No payment accounts available at the moment.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900">Payment Methods</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {accounts
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((account) => (
            <div
              key={account.id}
              onClick={() => !disabled && onAccountSelect?.(account)}
              className={`p-6 rounded-xl border-2 transition-all ${
                selectedAccountId === account.id
                  ? "border-primary bg-primary/5"
                  : "border-gray-200 hover:border-primary/50 bg-white"
              } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  {getAccountIcon(account.account_type)}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{account.name}</h3>
                  <p className="text-sm text-gray-500">{account.bank_name}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Account Number</p>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-lg font-semibold text-gray-900">
                      {account.account_number}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        copyToClipboard(account.account_number, account.id);
                      }}
                      className="p-1 hover:bg-gray-100 rounded transition"
                      title="Copy account number"
                    >
                      {copiedAccountId === account.id ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">Account Holder</p>
                  <p className="text-sm font-medium text-gray-900">{account.account_holder_name}</p>
                </div>

                <div className="pt-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">Instructions</p>
                  <p className="text-sm text-gray-700">{account.instructions}</p>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
