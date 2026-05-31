"use client";

import { useState, useEffect } from "react";
import { Crown, CheckCircle, Clock, Users, Star, Zap, Shield, BookOpen, Gamepad2, FileText, TrendingUp, Upload, Camera, AlertCircle } from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import { Plan } from "@shared/lib/apiTypes";
import Loader from "@shared/components/Loader";
import Navbar from "@shared/components/Navbar";
import Footer from "@shared/components/Footer";
import { useAuth } from "@shared/contexts/AuthContext";

export default function PremiumUpgradePage() {
  const { user, isLoggedIn } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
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
    const fetchPlans = async () => {
      try {
        const response = await apiClient.payment.getPlans();
        console.log('Plans response:', response);
        if (response.plans && Array.isArray(response.plans)) {
          setPlans(response.plans);
        } else if (Array.isArray(response)) {
          setPlans(response);
        } else {
          console.warn('Unexpected plans response structure:', response);
          // Add fallback mock plans for testing
          setPlans([
            {
              id: 1,
              name: 'Monthly Premium',
              price: '100',
              duration_days: 30,
              description: 'Perfect for short-term preparation',
              is_active: true
            },
            {
              id: 2,
              name: 'Quarterly Premium',
              price: '250',
              duration_days: 90,
              description: 'Best value for focused preparation',
              is_active: true
            },
            {
              id: 3,
              name: 'Yearly Premium',
              price: '800',
              duration_days: 365,
              description: 'Ultimate access for entire academic year',
              is_active: false
            }
          ]);
        }
      } catch (err) {
        console.error("Failed to fetch plans:", err);
        setError("Failed to load premium plans");
        // Add fallback mock plans even on error
        setPlans([
          {
            id: 1,
            name: 'Monthly Premium',
            price: '100',
            duration_days: 30,
            description: 'Perfect for short-term preparation',
            is_active: true
          },
          {
            id: 2,
            name: 'Quarterly Premium',
            price: '250',
            duration_days: 90,
            description: 'Best value for focused preparation',
            is_active: true
          }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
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

      const response = await apiClient.payment.submitPaymentProof(formDataToSend);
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
                    <p><strong>Account Name:</strong> Million Sime</p>
                    <p><strong>Account Number:</strong> 0905180028</p>
                    <p><strong>Instructions:</strong></p>
                  <ol className="list-decimal list-inside space-y-2 ml-4">
                    <li>Open your Telebirr app</li>
                    <li>Send payment to account</li>
                   
                    <li>Take screenshot of payment confirmation</li>
                    <li> send the receipt or screenshot </li>
                    <li>wait untill you approved to preium</li>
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
                  <p><strong>Account Name:</strong> Kebede Guta</p>
                  <p><strong>Account Number:</strong> 1000180359064</p>
                  <p><strong>Instructions:</strong></p>
                  <ol className="list-decimal list-inside space-y-2 ml-4">
                    <li>Visit any CBE branch or mobile banking </li>
                    <li>Deposit payment to  account</li>
                    <li>Include your name in the deposit slip</li>
                    <li>Keep the deposit receipt</li>
                    <li> send the receipt or screenshot </li>
                    <li>wait untill you approved to preium</li>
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
                I Have Made Payment - Submit Proof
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
      </div>
      <Footer />
    </div>
  );
}
