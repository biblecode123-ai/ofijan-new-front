"use client";

import { useState, useEffect } from "react";
import { Crown, CheckCircle, Clock, Users, Star, Zap, Shield, BookOpen, Gamepad2, FileText, TrendingUp, Upload, Camera, AlertCircle } from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import { paymentApi } from "@shared/lib/api";
import { Plan } from "@shared/lib/apiTypes";
import Loader from "@shared/components/Loader";
import Navbar from "@shared/components/Navbar";
import Footer from "@shared/components/Footer";
import { useAuth } from "@shared/contexts/AuthContext";

export default function PremiumUpgradePage() {
  const { user, isLoggedIn } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  // Payment proof submission state
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [formData, setFormData] = useState({
    transaction_id: '',
    payment_method: '',
    screenshot: null as File | null,
    notes: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        const [plansResponse, accountsResponse] = await Promise.all([
          paymentApi.getPlans(),
          paymentApi.getPaymentAccounts(),
        ]);

        const rawPlans = plansResponse?.data || plansResponse?.plans || [];
        if (Array.isArray(rawPlans) && rawPlans.length > 0) {
          setPlans(rawPlans);
        } else {
          setPlans([]);
        }

        const rawAccounts = accountsResponse?.data || accountsResponse?.accounts || [];
        if (Array.isArray(rawAccounts) && rawAccounts.length > 0) {
          setPaymentAccounts(rawAccounts);
        } else {
          setPaymentAccounts([]);
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
        setError("Failed to load premium plans");
        setPlans([]);
        setPaymentAccounts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handlePlanSelect = (plan: Plan) => {
    setSelectedPlan(plan);
  };

  const handlePaymentInitiate = () => {
    if (!selectedPlan) return;
    setShowPaymentForm(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      const maxSize = 4 * 1024 * 1024; // 4MB

      if (!allowedTypes.includes(file.type)) {
        setError('Please upload a valid image file (JPG, PNG)');
        return;
      }

      if (file.size > maxSize) {
        setError('File size must be less than 4MB');
        return;
      }

      setFormData(prev => ({
        ...prev,
        screenshot: file
      }));
      setError(null);
    }
  };

  const handleSubmitPaymentProof = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPlan) return;
    if (!formData.screenshot) {
      setError('Please upload a payment proof screenshot');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('plan_id', selectedPlan.id.toString());
      formDataToSend.append('amount', selectedPlan.price.toString());
      formDataToSend.append('transaction_id', formData.transaction_id);
      formDataToSend.append('payment_method', formData.payment_method);
      formDataToSend.append('screenshot', formData.screenshot);
      formDataToSend.append('notes', formData.notes);
      formDataToSend.append('student_name', user?.name || '');
      formDataToSend.append('student_id', user?.id || '');

      const response = await paymentApi.submitPaymentProof(formDataToSend);
      if (response.success) {
        setPaymentSuccess(true);
        setShowPaymentForm(false);
      } else {
        setError(response.message || 'Failed to submit payment proof');
      }
    } catch (err) {
      console.error('Error submitting payment proof:', err);
      setError('Failed to submit payment proof. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar isLoggedIn={isLoggedIn} />
        <div className="flex-1 pt-16">
          <div className="flex justify-center items-center min-h-96">
            <Loader />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar isLoggedIn={isLoggedIn} />
        <div className="flex-1 pt-16">
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <div className="mb-6">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Crown className="w-8 h-8 text-red-600" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-red-600 mb-4">Error Loading Plans</h2>
              <p className="text-gray-600 mb-6">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar isLoggedIn={isLoggedIn} />
      <div className="flex-1 pt-16">
        <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-dark rounded-full flex items-center justify-center mx-auto mb-6">
              <Crown className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Upgrade to Premium
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Unlock unlimited access to all premium features and excel in your exams
            </p>
          </div>

          {/* Premium Benefits */}
          <div className="bg-gradient-to-r from-primary/5 to-primary/[0.02] rounded-2xl p-8 mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              Premium Benefits
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Zap className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Unlimited Questions</h3>
                  <p className="text-sm text-gray-600">Access unlimited practice questions</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Gamepad2 className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Premium Quizzes</h3>
                  <p className="text-sm text-gray-600">Exclusive premium quiz content</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Real Exam Access</h3>
                  <p className="text-sm text-gray-600">Official exam simulations</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Advanced Analytics</h3>
                  <p className="text-sm text-gray-600">Detailed performance insights</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Shield className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Priority Support</h3>
                  <p className="text-sm text-gray-600">Fast customer support</p>
                </div>
              </div>
            </div>
          </div>

          {/* Plans */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
              Choose Your Premium Plan
            </h2>

            {plans.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600">No premium plans available at the moment.</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`relative bg-white rounded-2xl shadow-lg p-8 border-2 transition-all cursor-pointer hover:shadow-xl ${
                      selectedPlan?.id === plan.id
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-gray-200 hover:border-primary/30'
                    }`}
                    onClick={() => handlePlanSelect(plan)}
                  >
                    {plan.is_active && (
                      <div className="absolute top-4 right-4">
                        <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                          Popular
                        </span>
                      </div>
                    )}

                    <div className="text-center mb-6">
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">
                        {plan.name}
                      </h3>
                      <div className="text-4xl font-bold text-primary mb-4">
                        {plan.price} ETB
                      </div>
                      <p className="text-gray-600 mb-6">
                        {plan.duration_days} days access
                      </p>
                      {plan.description && (
                        <p className="text-sm text-gray-500">{plan.description}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span>Unlimited questions</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span>Premium quizzes</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span>Real exam access</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span>Advanced analytics</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Methods */}
          {selectedPlan && paymentAccounts.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Payment Methods
              </h2>

              <div className="grid md:grid-cols-2 gap-8 mb-8">
                {paymentAccounts.map((account) => (
                  <div key={account.id} className="bg-primary/5 border border-primary/20 rounded-lg p-6">
                    <h3 className="font-semibold text-primary mb-4 flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      {account.name}
                    </h3>
                    <div className="space-y-3 text-sm text-primary/80">
                      <p><strong>Account Name:</strong> {account.account_name || account.accountName}</p>
                      <p><strong>Account Number:</strong> {account.account_number || account.accountNumber}</p>
                      {account.account_holder && <p><strong>Account Holder:</strong> {account.account_holder}</p>}
                      {account.instructions && (
                        <>
                          <p><strong>Instructions:</strong></p>
                          <ol className="list-decimal list-inside space-y-2 ml-4">
                            {Array.isArray(account.instructions) ? account.instructions.map((instruction: string, idx: number) => (
                              <li key={idx}>{instruction}</li>
                            )) : <li>{account.instructions}</li>}
                          </ol>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

            <div className="mt-8">
              <button
                onClick={handlePaymentInitiate}
                className="w-full bg-gradient-to-r from-primary to-primary-dark text-white py-4 px-8 rounded-lg font-semibold hover:from-primary-dark hover:to-primary transition-all flex items-center justify-center gap-3"
              >
                <Crown className="w-5 h-5" />
                I Have Made Payment - Submit Proof
              </button>
            </div>
          </div>
        )}

        {/* Payment Proof Upload Section */}
        <div id="payment-proof-section" className="bg-primary/5 border border-primary/20 rounded-2xl p-8">
          <h2 className="text-2xl font-bold text-primary mb-6">
            Already Paid? Submit Payment Proof
          </h2>
          <p className="text-primary/80 mb-6">
            If you've already made payment manually, please upload your payment screenshot for verification.
          </p>

          {paymentSuccess ? (
            <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-green-800 mb-1">Payment Proof Submitted!</h3>
              <p className="text-sm text-green-600">Your payment proof is pending review. You will be notified once approved.</p>
            </div>
          ) : showPaymentForm ? (
            <form onSubmit={handleSubmitPaymentProof} className="space-y-5">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (ETB) *</label>
                <input type="text" value={selectedPlan?.price || ''} disabled
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed" />
              </div>

              {/* Transaction ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Transaction ID *</label>
                <input type="text" value={formData.transaction_id} onChange={(e) => setFormData(p => ({ ...p, transaction_id: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  placeholder="Enter transaction/receipt number" required />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
                <select value={formData.payment_method} onChange={(e) => setFormData(p => ({ ...p, payment_method: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent" required>
                  <option value="">Select payment method</option>
                  {paymentAccounts.map(acc => (
                    <option key={acc.id} value={acc.name}>{acc.name}</option>
                  ))}
                </select>
              </div>

              {/* Screenshot Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Screenshot *</label>
                {formData.screenshot ? (
                  <div className="relative">
                    <img src={URL.createObjectURL(formData.screenshot)} alt="Payment screenshot" className="w-full max-h-48 object-contain rounded-lg border border-gray-300" />
                    <button type="button" onClick={() => setFormData(p => ({ ...p, screenshot: null }))}
                      className="absolute top-2 right-2 p-1.5 bg-white rounded-full shadow hover:bg-gray-100 transition">
                      <X className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                ) : (
                  <label className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer block">
                    <input type="file" accept="image/jpeg,image/jpg,image/png" onChange={handleFileUpload} className="hidden" />
                    <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600 mb-1">Click to upload payment screenshot</p>
                    <p className="text-xs text-gray-500">JPG, PNG (max 4MB)</p>
                  </label>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea value={formData.notes} onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none" rows={2}
                  placeholder="Any additional info..." />
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button type="submit" disabled={uploading}
                  className="flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                  {uploading ? (
                    <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</>
                  ) : 'Submit Payment Proof'}
                </button>
                <button type="button" onClick={() => setShowPaymentForm(false)}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center">
              <button
                onClick={() => { setShowPaymentForm(true); setError(null); }}
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white py-3 px-6 rounded-lg font-semibold transition-colors"
              >
                <Camera className="w-5 h-5" />
                Upload Payment Screenshot
              </button>
            </div>
          )}
        </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
