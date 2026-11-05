"use client";

import { useState, useRef, useEffect } from 'react';
import { ShieldCheck, Upload, X, AlertCircle, CheckCircle, Clock, Loader2 } from 'lucide-react';
import OptimizedImage from '@/shared/components/OptimizedImage';
import { paymentApi, paymentErrorMessage } from '@shared/lib/apiClient';
import { apiClient } from '@shared/lib/apiClient';
import { premiumUnavailableMessage } from '@shared/lib/accessRules';
import { usePremiumAvailability } from '@shared/hooks/usePremiumAvailability';
import { isPaidPlan } from '@shared/lib/plans';
import { usePaymentUploadGate } from '@shared/hooks/usePaymentUploadGate';

interface PremiumUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PremiumUpgradeModal({ isOpen, onClose, onSuccess }: PremiumUpgradeModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [paymentAccounts, setPaymentAccounts] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  // A payment awaiting admin review blocks the upload form until the admin
  // approves or rejects it. Re-checks each time the modal opens so a rejected
  // payment (which unlocks re-upload) or an approved one is reflected.
  const { gateLoading, blockedPayment, checkGate, setBlocked } =
    usePaymentUploadGate(isOpen);
  // Department Premium eligibility: no upgrade flow below the question
  // threshold — the modal shows the exact backend message instead.
  const { availability, ineligible } = usePremiumAvailability();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const premiumPlan =
    plans.find((p: any) => p.name?.toLowerCase().includes('premium')) ||
    plans[0];

  useEffect(() => {
    if (!isOpen) return;
    if (paymentAccounts.length === 0) {
      setAccountsLoading(true);
      Promise.all([
        apiClient.payment.getPaymentAccounts(),
        apiClient.payment.getPlans(),
      ]).then(([acctRes, planRes]) => {
        setPaymentAccounts(acctRes.accounts || []);
        // Only paid plans belong in a payment flow — free is the default state.
        setPlans((planRes.plans || []).filter((p: any) => isPaidPlan(p) && !p.name?.toLowerCase().includes('tutorial')));
      }).finally(() => setAccountsLoading(false));
    }
  }, [isOpen, paymentAccounts.length]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadError(null);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUploadProof = async () => {
    if (ineligible) {
      setUploadStatus('error');
      setUploadError(availability?.message || premiumUnavailableMessage(availability?.min_questions));
      return;
    }
    if (!selectedFile || !premiumPlan) {
      setUploadStatus('error');
      setUploadError(premiumPlan
        ? 'Please select a file to upload.'
        : "Subscription plans aren't available yet. Please try again in a moment.");
      return;
    }

    setIsUploading(true);
    setUploadStatus('idle');
    setUploadError(null);

    try {
      const fd = new FormData();
      fd.append('plan_id', String(premiumPlan.id));
      if (premiumPlan.price != null) fd.append('amount', String(premiumPlan.price));
      fd.append('screenshot', selectedFile);

      await paymentApi.submitPaymentProof(fd);
      setUploadStatus('success');
      onSuccess();
      setTimeout(() => {
        onClose();
        setUploadStatus('idle');
        setSelectedFile(null);
        setPreviewUrl(null);
      }, 2000);
    } catch (err: any) {
      if (err?.status === 409) {
        // Backend rejected the duplicate: a payment is already pending review.
        setBlocked({ status: 'pending' });
        // Bump the seq guard so a stale in-flight gate check (issued before
        // this submission) can't clear the block with outdated "allowed" data.
        checkGate();
        setUploadStatus('error');
        setUploadError('You already have a payment awaiting review. Please wait for the admin to approve or reject it.');
      } else {
        setUploadStatus('error');
        setUploadError(paymentErrorMessage(err, 'Failed to upload. Please try again.'));
      }
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900">Premium Upgrade</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-8">
          {gateLoading ? (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
              <p className="text-slate-500">Checking payment status...</p>
            </div>
          ) : ineligible ? (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Clock className="w-10 h-10 text-amber-600" />
              </div>
              <h4 className="text-xl font-bold text-slate-900 mb-3">
                Premium is not available yet
              </h4>
              <p className="text-slate-600 leading-relaxed max-w-md mx-auto">
                {availability?.message ||
                  premiumUnavailableMessage(availability?.min_questions)}
              </p>
              <p className="text-sm text-slate-500 mt-4 max-w-md mx-auto">
                All current questions stay free — keep practicing while we add more
                questions and study materials for your department.
              </p>
            </div>
          ) : blockedPayment ? (
            <div className="text-center py-10">
              <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Clock className="w-10 h-10 text-amber-600" />
              </div>
              <h4 className="text-2xl font-bold text-slate-900 mb-2">Payment Awaiting Review</h4>
              <p className="text-slate-500 max-w-sm mx-auto">
                You already have a payment pending admin verification. You can only submit a new
                receipt after the admin approves or rejects your current payment.
              </p>
            </div>
          ) : uploadStatus === 'success' ? (
            <div className="text-center py-10">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h4 className="text-2xl font-bold text-slate-900 mb-2">Proof Submitted!</h4>
              <p className="text-slate-500">
                Your payment proof has been sent to our team. We'll notify you once it's verified.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
                <h4 className="font-bold text-indigo-900 mb-2">Payment Instructions</h4>
                <p className="text-sm text-indigo-800 leading-relaxed">
                  Please transfer <strong>{premiumPlan ? `${premiumPlan.price} ETB` : 'the designated plan fee'}</strong> to any of the following accounts and upload a screenshot of the transaction.
                </p>
                {accountsLoading ? (
                  <p className="text-sm text-indigo-600 mt-2 animate-pulse">Loading accounts...</p>
                ) : (
                  <ul className="mt-3 space-y-2 text-sm text-indigo-800 font-medium">
                    {paymentAccounts.length > 0 ? paymentAccounts.map((acc: any) => (
                      <li key={acc.id} className="flex items-start gap-2">
                        <span>•</span>
                        <span>
                          <strong>{acc.bank_name || acc.name}</strong>: {acc.account_number}
                          {acc.account_holder_name ? ` (${acc.account_holder_name})` : ''}
                          {acc.instructions ? <span className="block text-xs text-indigo-600 font-normal mt-0.5">{acc.instructions}</span> : ''}
                        </span>
                      </li>
                    )) : (
                      <>
                        <li>• Telebirr: 0905180028 (Millon Isme)</li>
                        <li>• CBE: 1000180359064 (Kebede Guta)</li>
                      </>
                    )}
                  </ul>
                )}
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${previewUrl ? 'border-primary bg-primary/5' : 'border-slate-200 hover:border-primary hover:bg-slate-50'
                  }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />

                {previewUrl ? (
                  <div className="space-y-4">
                    <OptimizedImage
                      src={previewUrl}
                      alt="Proof preview"
                      className="max-h-48 mx-auto rounded-lg shadow-md border border-white"
                    />
                    <p className="text-sm text-primary font-bold">Screenshot Selected</p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        setPreviewUrl(null);
                      }}
                      className="text-xs text-rose-500 hover:underline"
                    >
                      Change Image
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
                      <Upload className="w-8 h-8 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-slate-900 font-bold">Click to upload screenshot</p>
                      <p className="text-xs text-slate-500 mt-1">PNG, JPG up to 5MB</p>
                    </div>
                  </div>
                )}
              </div>

              {uploadStatus === 'error' && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-600 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4" />
                  {uploadError || 'Failed to upload. Please try again.'}
                </div>
              )}

              <button
                disabled={!selectedFile || isUploading}
                onClick={handleUploadProof}
                className="w-full py-4 bg-primary hover:bg-primary-dark disabled:bg-slate-200 disabled:cursor-not-allowed text-white rounded-xl font-bold transition flex items-center justify-center gap-3"
              >
                {isUploading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-5 h-5" />
                    Submit for Verification
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}