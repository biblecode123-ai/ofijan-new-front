"use client";

import StudentLayout from "@shared/components/StudentLayout";
import { useState, useEffect } from "react";
import { Crown, CheckCircle, Clock, Users, Star, Zap, Shield, BookOpen, Gamepad2, FileText, TrendingUp } from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import { Plan } from "@shared/lib/apiTypes";
import Loader from "@shared/components/Loader";

export default function PremiumUpgradePage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await apiClient.payment.getPlans();
        if (response.plans) {
          setPlans(response.plans);
        }
      } catch (err) {
        console.error("Failed to fetch plans:", err);
        setError("Failed to load premium plans");
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, []);

  const handlePlanSelect = (plan: Plan) => {
    setSelectedPlan(plan);
  };

  const handlePaymentInitiate = async () => {
    if (!selectedPlan) return;

    try {
      const response = await apiClient.payment.initiate({
        plan_id: selectedPlan.id,
        payment_method: 'telebirr', // Default payment method
        amount: selectedPlan.price,
        currency: 'ETB'
      });
      if (response.success && response.data?.payment_url) {
        // Redirect to payment URL
        window.location.href = response.data.payment_url;
      } else {
        // Show manual payment instructions
        setError("Payment initiation failed. Please follow manual payment instructions.");
      }
    } catch (err) {
      console.error("Failed to initiate payment:", err);
      setError("Failed to initiate payment. Please try again.");
    }
  };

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
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mx-auto mb-6">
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
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-2xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Premium Benefits
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <Zap className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Unlimited Questions</h3>
                <p className="text-sm text-gray-600">Access unlimited practice questions</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Gamepad2 className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Premium Quizzes</h3>
                <p className="text-sm text-gray-600">Exclusive premium quiz content</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Real Exam Access</h3>
                <p className="text-sm text-gray-600">Official exam simulations</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Advanced Analytics</h3>
                <p className="text-sm text-gray-600">Detailed performance insights</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                <Shield className="w-4 h-4 text-red-600" />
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
                      ? 'border-purple-500 ring-2 ring-purple-200'
                      : 'border-gray-200 hover:border-purple-300'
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
                    <div className="text-4xl font-bold text-purple-600 mb-4">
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
        {selectedPlan && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Payment Methods
            </h2>
            
            <div className="grid md:grid-cols-2 gap-8 mb-8">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="font-semibold text-blue-900 mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Telebirr
                </h3>
                <div className="space-y-3 text-sm text-blue-800">
                  <p><strong>Account Name:</strong> Ofijan Official</p>
                  <p><strong>Account Number:</strong> +251900123456</p>
                  <p><strong>Instructions:</strong></p>
                  <ol className="list-decimal list-inside space-y-2 ml-4">
                    <li>Open your Telebirr app</li>
                    <li>Send payment to Ofijan Official account</li>
                    <li>Include your student ID in the payment note</li>
                    <li>Take screenshot of payment confirmation</li>
                  </ol>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <h3 className="font-semibold text-green-900 mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  CBE (Commercial Bank of Ethiopia)
                </h3>
                <div className="space-y-3 text-sm text-green-800">
                  <p><strong>Bank Name:</strong> Commercial Bank of Ethiopia</p>
                  <p><strong>Account Name:</strong> Ofijan Technologies PLC</p>
                  <p><strong>Account Number:</strong> 1000123456789</p>
                  <p><strong>Instructions:</strong></p>
                  <ol className="list-decimal list-inside space-y-2 ml-4">
                    <li>Visit any CBE branch</li>
                    <li>Deposit payment to Ofijan account</li>
                    <li>Include your Student ID in the deposit slip</li>
                    <li>Keep the deposit receipt</li>
                  </ol>
                </div>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
                <h3 className="font-semibold text-purple-900 mb-4 flex items-center gap-2">
                  <Star className="w-5 h-5" />
                  Chapa
                </h3>
                <div className="space-y-3 text-sm text-purple-800">
                  <p><strong>Payment Method:</strong> Chapa</p>
                  <p><strong>Instructions:</strong></p>
                  <ol className="list-decimal list-inside space-y-2 ml-4">
                    <li>Open Chapa app or website</li>
                    <li>Select "Send Money" option</li>
                    <li>Enter Ofijan account details</li>
                    <li>Complete payment with your Student ID as reference</li>
                    <li>Save transaction confirmation</li>
                  </ol>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                onClick={handlePaymentInitiate}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-4 px-8 rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all flex items-center justify-center gap-3"
              >
                <Crown className="w-5 h-5" />
                Upgrade to Premium - {selectedPlan.price} ETB
              </button>
            </div>
          </div>
        )}

        {/* Manual Payment Proof */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8">
          <h2 className="text-2xl font-bold text-yellow-900 mb-6">
            Already Paid? Submit Payment Proof
          </h2>
          <p className="text-yellow-800 mb-6">
            If you've already made payment manually, please submit your payment proof for verification.
          </p>
          
          <div className="text-center">
            <a
              href="/student/premium/submit-proof"
              className="inline-flex items-center gap-2 bg-yellow-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-yellow-700 transition-colors"
            >
              <FileText className="w-5 h-5" />
              Submit Payment Proof
            </a>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
