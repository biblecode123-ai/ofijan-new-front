"use client";

import StudentLayout from "@shared/components/StudentLayout";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Clock, CheckCircle, AlertCircle, Crown, RefreshCw, Upload } from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import Loader from "@shared/components/Loader";
import PendingPaymentBanner from "@shared/components/PendingPaymentBanner";

export default function PaymentStatusPage() {
  const router = useRouter();
  const params = useParams();
  const paymentId = params.id as string;
  
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // `silent` refreshes (the polling below) keep the current screen on a
  // network hiccup instead of swapping it for the error page.
  const fetchPaymentStatus = useCallback(async (silent = false) => {
    try {
      const response = await apiClient.payment.getMyPayments();
      if (response.payments) {
        setPayments(response.payments);
      }
      if (!silent) setError(null);
    } catch {
      if (!silent) setError('Failed to load payment status');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPaymentStatus();
  }, [fetchPaymentStatus]);

  const getPaymentStatus = (status: string) => {
    switch (status) {
      case 'pending':
        return {
          textColor: 'text-yellow-700',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          icon: <Clock className="w-5 h-5" />,
          text: 'Pending Review',
          description: 'Your payment is being reviewed by our admin team'
        };
      case 'approved':
        return {
          textColor: 'text-green-700',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          icon: <CheckCircle className="w-5 h-5" />,
          text: 'Payment Approved',
          description: 'Your payment has been approved and premium is now active'
        };
      case 'rejected':
        return {
          textColor: 'text-red-700',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          icon: <AlertCircle className="w-5 h-5" />,
          text: 'Payment Rejected',
          description: 'Your payment was rejected. Please check the details and try again.'
        };
      case 're_upload_requested':
      case 're-upload-requested':
        return {
          textColor: 'text-orange-700',
          bgColor: 'bg-orange-50',
          borderColor: 'border-orange-200',
          icon: <Upload className="w-5 h-5" />,
          text: 'New Receipt Needed',
          description: 'Our team needs a clearer or corrected receipt before your payment can be approved.'
        };
      default:
        return {
          textColor: 'text-gray-700',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          icon: <Clock className="w-5 h-5" />,
          text: 'Unknown Status',
          description: 'Payment status could not be determined'
        };
    }
  };

  const currentPayment = payments.find(p => p.id === parseInt(paymentId));
  const currentStatus = String(currentPayment?.status ?? '').toLowerCase();
  const isPending = currentStatus === 'pending';
  const needsReUpload = currentStatus === 're_upload_requested' || currentStatus === 're-upload-requested';
  const reUploadReason: string | null = currentPayment?.reason || currentPayment?.admin_note || null;

  // While the receipt is being checked, re-read the status every 45 seconds
  // so the page updates by itself. Stops as soon as the status is no longer
  // pending, and when the page is left.
  useEffect(() => {
    if (!isPending) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void fetchPaymentStatus(true);
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [isPending, fetchPaymentStatus]);

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex justify-center items-center min-h-96">
          <Loader />
        </div>
      </StudentLayout>
    );
  }

  if (error) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <div className="mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading Payment Status</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={() => router.push('/student/premium')}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Premium
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

  if (!currentPayment) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <div className="mb-6">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-yellow-600" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-yellow-700 mb-4">Payment Not Found</h1>
            <p className="text-gray-600 mb-6">
              The payment you're looking for could not be found in our records.
            </p>
            <button
              onClick={() => router.push('/student/premium')}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Premium
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

  const status = getPaymentStatus(currentStatus);

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Pending payment banner — visible even while this page loads its status */}
        <div className="mb-6">
          <PendingPaymentBanner />
        </div>
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/student/premium')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Back to Premium Plans
          </button>
        </div>

        {/* Payment Status Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="text-center mb-6">
            <div className={`w-16 h-16 ${status.bgColor} ${status.textColor} rounded-full flex items-center justify-center mx-auto mb-4`} aria-hidden="true">
              {status.icon}
            </div>
            <h1 className={`text-3xl font-bold ${status.textColor} mb-2`}>
              {status.text}
            </h1>
            <p className="text-gray-600" role="status" aria-live="polite">
              {status.description}
            </p>
            {isPending && (
              <p className="text-xs text-gray-500 mt-2">This page checks for updates automatically.</p>
            )}
          </div>

          {/* Payment Details */}
          <div className="border-t pt-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Payment Details</h2>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-1">Plan</h3>
                <p className="text-lg font-medium text-gray-900">{currentPayment?.plan?.name || 'Unknown Plan'}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-1">Amount</h3>
                <p className="text-lg font-medium text-gray-900">{currentPayment?.amount || 0} ETB</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-1">Payment Method</h3>
                <p className="text-lg font-medium text-gray-900">{currentPayment?.payment_method || 'Unknown'}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-1">Transaction ID</h3>
                <p className="text-lg font-medium text-gray-900">{currentPayment?.transaction_id || 'N/A'}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-1">Submitted Date</h3>
                <p className="text-lg font-medium text-gray-900">
                  {currentPayment?.created_at ? new Date(currentPayment.created_at).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-1">Last Updated</h3>
                <p className="text-lg font-medium text-gray-900">
                  {currentPayment?.updated_at ? new Date(currentPayment.updated_at).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>

            {/* Status Specific Actions */}
            {needsReUpload && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 mt-6">
                <h2 className="text-lg font-semibold text-orange-900 mb-3">What to do next</h2>
                {reUploadReason && (
                  <p className="text-orange-900 mb-3">
                    <span className="font-semibold">Note from our team:</span> {reUploadReason}
                  </p>
                )}
                <p className="text-orange-800 mb-4">
                  Upload a new screenshot of your payment receipt so our team can finish checking it.
                </p>
                <Link
                  href="/student/premium?step=re-upload"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  Upload a new receipt
                </Link>
              </div>
            )}

            {isPending && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-6">
                <h3 className="text-lg font-semibold text-blue-900 mb-3">What happens next?</h3>
                <div className="space-y-3 text-blue-800">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-blue-600 font-semibold">1</span>
                    </div>
                    <div>
                      <p className="font-medium">Admin Review</p>
                      <p className="text-sm">Our team will review your payment within 24 hours</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-blue-600 font-semibold">2</span>
                    </div>
                    <div>
                      <p className="font-medium">Premium Activation</p>
                      <p className="text-sm">Once approved, your premium access will be activated immediately</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-blue-600 font-semibold">3</span>
                    </div>
                    <div>
                      <p className="font-medium">Notification</p>
                      <p className="text-sm">You'll receive email notification when your premium is activated</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentStatus === 'rejected' && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 mt-6">
                <h3 className="text-lg font-semibold text-red-900 mb-3">Payment Rejected</h3>
                <p className="text-red-800 mb-4">
                  Your payment was rejected. Please check the payment details and try again with correct information.
                </p>
                <div className="flex gap-4 mt-6">
                  <button
                    onClick={() => window.location.reload()}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => router.push('/student/premium')}
                    className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    Back to Plans
                  </button>
                </div>
              </div>
            )}

            {currentStatus === 'approved' && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6 mt-6">
                <div className="text-center">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Crown className="w-10 h-10 text-green-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-green-600 mb-4">Premium Activated!</h3>
                  <p className="text-green-800 mb-6">
                    Congratulations! Your premium subscription is now active. You can now access all premium features.
                  </p>
                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={() => router.push('/')}
                      className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Go to Home
                    </button>
                    <button
                      onClick={() => router.push('/student/exam')}
                      className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      Browse Premium Exams
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
