"use client";

import Navbar from "@shared/components/Navbar";
import Footer from "@shared/components/Footer";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Upload, FileText, Camera, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import { paymentApi } from "@shared/lib/api";
import Loader from "@shared/components/Loader";
import { useAuth } from "@shared/contexts/AuthContext";

// Define PaymentProofRequest interface inline since it's not exported from apiTypes
interface PaymentProofRequest {
  payment_id: number;
  proof_file_path?: string;
  proof_description?: string;
  additional_notes?: string;
  plan_id?: number;
  amount?: number;
  transaction_id?: string;
  payment_method?: string;
  screenshot?: any;
  notes?: string;
}

// Define payment method info interface
interface PaymentMethodInfo {
  name: string;
  accountName: string;
  accountNumber: string;
  accountHolder: string;
  instructions?: string[];
}

export default function PaymentProofPage() {
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();
  const params = useParams();
  const planId = params.id as string;
  
  const [plan, setPlan] = useState<any>(null);
  const [paymentAccounts, setPaymentAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploading, setUploading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState<PaymentProofRequest>({
    payment_id: parseInt(planId),
    proof_file_path: '',
    proof_description: '',
    additional_notes: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch plan details
        const plansResponse = await paymentApi.getPlans();
        if (plansResponse.plans) {
          const selectedPlan = plansResponse.plans.find((p: any) => p.id === parseInt(planId));
          setPlan(selectedPlan);
          if (selectedPlan) {
            setFormData(prev => ({
              ...prev,
              amount: Number(selectedPlan.price)
            }));
          }
        }

        // Fetch payment accounts
        const accountsResponse = await paymentApi.getPaymentAccounts();
        if (accountsResponse.data && Array.isArray(accountsResponse.data)) {
          setPaymentAccounts(accountsResponse.data);
        } else if (Array.isArray(accountsResponse)) {
          setPaymentAccounts(accountsResponse);
        }
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError('Failed to load plan details');
      } finally {
        setLoading(false);
      }
    };

    if (planId) {
      fetchData();
    }
  }, [planId]);

  const handleInputChange = (field: keyof PaymentProofRequest, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type and size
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.screenshot) {
      setError('Please upload a payment proof screenshot');
      return;
    }
    
    setUploading(true);
    setError(null);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('plan_id', formData.plan_id?.toString() || '');
      formDataToSend.append('amount', formData.amount?.toString() || '');
      formDataToSend.append('transaction_id', formData.transaction_id || '');
      formDataToSend.append('payment_method', formData.payment_method || '');
      formDataToSend.append('screenshot', formData.screenshot);
      formDataToSend.append('notes', formData.notes || '');
      formDataToSend.append('student_name', user?.name || '');
      formDataToSend.append('student_id', user?.id || '');

      const response = await paymentApi.submitPaymentProof(formDataToSend);
      if (response.success) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/student/premium');
        }, 2000);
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

  const getPaymentMethodInfo = (): PaymentMethodInfo | null => {
    const selectedAccount = paymentAccounts.find(
      (acc) => acc.name?.toLowerCase() === formData.payment_method?.toLowerCase()
    );
    if (!selectedAccount) return null;

    return {
      name: selectedAccount.name,
      accountName: selectedAccount.account_name || selectedAccount.accountName,
      accountNumber: selectedAccount.account_number || selectedAccount.accountNumber,
      accountHolder: selectedAccount.account_holder || 'Your Name',
      instructions: selectedAccount.instructions || []
    };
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

  if (!plan) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar isLoggedIn={isLoggedIn} />
        <div className="flex-1 pt-16">
          <div className="max-w-2xl mx-auto px-4 py-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10 text-red-600" />
              </div>
              <h1 className="text-3xl font-bold text-red-600 mb-4">
                Plan Not Found
              </h1>
              <p className="text-lg text-gray-600 mb-8">
                The premium plan you're looking for doesn't exist or has been removed.
              </p>
              <button
                onClick={() => router.push('/student/premium')}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Back to Premium Plans
              </button>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar isLoggedIn={isLoggedIn} />
        <div className="flex-1 pt-16">
          <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold text-green-600 mb-4">
              Payment Proof Submitted Successfully!
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              Your payment proof has been submitted and is now pending review by our admin team.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">What happens next?</h3>
              <div className="space-y-3 text-blue-800">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <span className="text-blue-600 font-semibold">1</span>
                  </div>
                  <div>
                    <p className="font-medium">Admin Review</p>
                    <p className="text-sm">Our team will review your payment proof within 24 hours</p>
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
            
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push('/student/dashboard')}
                className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Back to Dashboard
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Submit Another Payment
              </button>
            </div>
          </div>
        </div>
        </div>
        <Footer />
      </div>
    );
  }

  const paymentMethodInfo = getPaymentMethodInfo();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar isLoggedIn={isLoggedIn} />
      <div className="flex-1 pt-16">
        <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Premium Plans
          </button>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Payment Form */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-6">
                Submit Payment Proof
              </h1>

                {plan && (
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 mb-6">
                    <h2 className="text-xl font-semibold text-purple-900 mb-2">
                      {plan.name} - {plan.price} ETB
                    </h2>
                    <p className="text-purple-700">
                      {plan.duration_days} days premium access
                    </p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Transaction ID */}
                  <div>
                    <label htmlFor="transaction_id" className="block text-sm font-medium text-gray-700 mb-2">
                      Transaction ID *
                    </label>
                    <input
                      type="text"
                      id="transaction_id"
                    value={formData.transaction_id}
                    onChange={(e) => handleInputChange('transaction_id', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your transaction ID"
                    required
                  />
                </div>

                {/* Payment Method */}
                <div>
                  <label htmlFor="payment_method" className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Method *
                  </label>
                  <select
                    id="payment_method"
                    value={formData.payment_method}
                    onChange={(e) => handleInputChange('payment_method', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select payment method</option>
                    {paymentAccounts.map((account) => (
                      <option key={account.id} value={account.name}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Screenshot Upload */}
                <div>
                  <label htmlFor="screenshot" className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Screenshot *
                  </label>
                  <div className="relative">
                    <input
                      type="file"
                      id="screenshot"
                      onChange={handleFileUpload}
                      accept="image/*"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent file:mr-2"
                      required
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <Camera className="w-5 h-5 text-gray-400" />
                    </div>
                  </div>
                  {formData.screenshot && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-gray-700">
                          {formData.screenshot.name} ({(formData.screenshot.size / 1024 / 1024).toFixed(2)} MB)
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div>
                  <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
                    Additional Notes (Optional)
                  </label>
                  <textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Any additional information about your payment"
                  />
                </div>

                {/* Error Message */}
                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-red-600" />
                      <span className="text-red-800">{error}</span>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin"></div>
                      Submitting Payment Proof...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Submit Payment Proof
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Payment Method Info */}
          <div className="lg:col-span-1">
            {paymentMethodInfo && (
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                  {paymentMethodInfo.name === 'Telebirr' && <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center"><Upload className="w-4 h-4 text-blue-600" /></div>}
                  {paymentMethodInfo.name === 'CBE' && <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center"><FileText className="w-4 h-4 text-green-600" /></div>}
                  {paymentMethodInfo.name === 'Chapa' && <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center"><FileText className="w-4 h-4 text-purple-600" /></div>}
                  Payment Instructions: {paymentMethodInfo.name}
                </h2>
                
                <div className="bg-gradient-to-br from-blue-50 to-green-50 border border-blue-200 rounded-lg p-6">
                  <div className="mb-4">
                    <h3 className="font-semibold text-blue-900 mb-2">
                      Account Details
                    </h3>
                    <div className="space-y-2 text-blue-800">
                      <p>
                        <strong>Account Name:</strong> {paymentMethodInfo.accountName}
                      </p>
                      <p>
                        <strong>Account Number:</strong> {paymentMethodInfo.accountNumber}
                      </p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-3">
                      Payment Instructions
                    </h3>
                    <ol className="list-decimal list-inside space-y-3 text-blue-800">
                      {paymentMethodInfo.instructions?.map((instruction: any, index: number) => (
                        <li key={index} className="flex items-start gap-3">
                          <span className="font-medium text-blue-900">{index + 1}.</span>
                          <span>{instruction}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
      <Footer />
    </div>
  );
}
