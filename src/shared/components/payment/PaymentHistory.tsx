"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Clock, CheckCircle, XCircle, AlertCircle, Loader2, Eye, Calendar } from "lucide-react";
import { Payment, PaymentHistoryResponse } from "@/shared/lib/apiTypes";
import { paymentApi } from "@shared/lib/apiClient";
import { BACKEND_URL } from "@shared/lib/config";

const STORAGE_BASE = `${BACKEND_URL}/storage/`;

/** Normalize a receipt path to a full URL — handles both absolute http
 * URLs and relative storage paths (strips a leading slash if present). */
function receiptUrl(path?: string | null): string {
  if (!path) return "";
  return path.startsWith("http") ? path : `${STORAGE_BASE}${path.replace(/^\//, "")}`;
}

interface PaymentHistoryProps {
  refreshTrigger?: number;
}

export default function PaymentHistory({ refreshTrigger }: PaymentHistoryProps) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  useEffect(() => {
    async function loadPayments() {
      try {
        setLoading(true);
        const data: PaymentHistoryResponse = await paymentApi.getMyPayments();
        setPayments(data.payments?.data || []);
        setError(null);
      } catch (err) {
        setError("Failed to load payment history. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadPayments();
  }, [refreshTrigger]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "rejected":
        return <XCircle className="w-5 h-5 text-red-600" />;
      case "pending":
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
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

  if (payments.length === 0) {
    return (
      <div className="text-center p-8">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Clock className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Payment History</h3>
        <p className="text-gray-600 text-sm">
          You haven't made any payments yet. Select a plan to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Payment History</h2>
        <span className="text-sm text-gray-500">{payments.length} payment(s)</span>
      </div>

      <div className="space-y-3">
        {payments.map((payment) => (
          <div
            key={payment.id}
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                {getStatusIcon(payment.status)}
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {payment.plan?.name || "Unknown Plan"}
                  </h3>
                  <p className="text-sm text-gray-500">
                    Transaction ID: {payment.transaction_id}
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(
                  payment.status
                )}`}
              >
                {payment.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm mb-3">
              <div>
                <p className="text-gray-500">Amount</p>
                <p className="font-semibold text-gray-900">{payment.amount} ETB</p>
              </div>
              <div>
                <p className="text-gray-500">Payment Method</p>
                <p className="font-semibold text-gray-900">{payment.payment_method}</p>
              </div>
              <div>
                <p className="text-gray-500">Date</p>
                <p className="font-semibold text-gray-900 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(payment.created_at)}
                </p>
              </div>
              {payment.admin_id && (
                <div>
                  <p className="text-gray-500">Processed By</p>
                  <p className="font-semibold text-gray-900">Admin #{payment.admin_id}</p>
                </div>
              )}
            </div>

            {payment.notes && (
              <div className="mb-3">
                <p className="text-xs text-gray-500 mb-1">Notes</p>
                <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded">{payment.notes}</p>
              </div>
            )}

            {payment.screenshot && (
              <button
                onClick={() => setSelectedPayment(payment)}
                className="flex items-center gap-2 text-sm text-primary hover:text-primary-dark transition"
              >
                <Eye className="w-4 h-4" />
                View Screenshot
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Screenshot Modal */}
      {selectedPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setSelectedPayment(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Payment Screenshot</h3>
              <button
                onClick={() => setSelectedPayment(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <XCircle className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="p-4">
              <Image
                src={receiptUrl(selectedPayment.screenshot)}
                alt="Payment screenshot"
                width={640}
                height={480}
                className="w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
