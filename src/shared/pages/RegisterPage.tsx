"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trophy, Mail, Lock, User, Phone, MessageCircle, CheckCircle, BookOpen, Eye, EyeOff, Shield, AlertCircle, Github, Sparkles, ArrowRight, Camera, Upload, Zap, Award, Target } from 'lucide-react';
import { useState, useEffect } from 'react';
import { initiateGoogleAuth } from '../lib/googleAuth';
import Image from 'next/image';

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1); // Multi-step form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [telegramId, setTelegramId] = useState('');
  const [preferredCategories, setPreferredCategories] = useState<string[]>([]);
  const [showResourceCount, setShowResourceCount] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  
  // Dynamic stats - simplified for now
  const [resourceStats, setResourceStats] = useState({ totalExams: 0, totalGamingQuestions: 0 });

  useEffect(() => {
    // Simulate resource count based on selected categories
    if (preferredCategories.length > 0) {
      setResourceStats({
        totalExams: preferredCategories.length * 15,
        totalGamingQuestions: preferredCategories.length * 50
      });
    } else {
      setResourceStats({ totalExams: 0, totalGamingQuestions: 0 });
    }
  }, [preferredCategories]);

  const examCategories = [
    { name: 'Grade 6', icon: '🎒', description: 'Elementary school level exams' },
    { name: 'Grade 8', icon: '📖', description: 'Middle school level exams' },
    { name: 'Grade 12 Social', icon: '🌍', description: 'Grade 12 Social Studies' },
    { name: 'Grade 12 Natural', icon: '🔬', description: 'Grade 12 Natural Sciences' },
    { name: 'Exit Exam', icon: '🎓', description: 'University entrance exams' },
    { name: 'CoC', icon: '🏢', description: 'Certificate of Competence' },
    { name: 'Job Exam', icon: '💼', description: 'Employment & Career exams' },
    { name: 'GAT', icon: '🌐', description: 'General Aptitude Test' },
  ];

  const handleCategoryToggle = (category: { name: string; icon: string; description: string }) => {
    if (preferredCategories.includes(category.name)) {
      setPreferredCategories(preferredCategories.filter(c => c !== category.name));
    } else {
      setPreferredCategories([...preferredCategories, category.name]);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Password strength calculation
  useEffect(() => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    setPasswordStrength(strength);
  }, [password]);

  // Form validation
  const validateStep1 = () => {
    const errors: Record<string, string> = {};
    
    if (!name.trim()) errors.name = 'Full name is required';
    else if (!/^[\p{L}\s\-\.]+$/u.test(name)) errors.name = 'Name can only contain letters, spaces, hyphens, and periods';
    if (!email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Invalid email format';
    
    if (!phone.trim()) errors.phone = 'Phone number is required';
    else if (!/^\d{10,15}$/.test(phone.replace(/[^\d]/g, ''))) errors.phone = 'Invalid phone number';
    
    if (!telegramId.trim()) errors.telegramId = 'Telegram username is required';
    if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(password)) {
      errors.password = 'Password must include uppercase, lowercase, number, and a special character (@$!%*?&)';
    }
    if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match';
    
    if (!agreeToTerms) errors.agreeToTerms = 'You must agree to the terms and conditions';
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!validateStep1()) {
      setError('Please fix the errors below');
      return;
    }

    setStep(2);
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (preferredCategories.length === 0) {
      setError('Please select at least one exam category.');
      return;
    }
    setShowResourceCount(true);
  };

  const handleGoogleRegister = async () => {
    setError('');
    setIsGoogleLoading(true);

    try {
      const response = await initiateGoogleAuth();
      
      // Store token and user data
      if (response.token) {
        localStorage.setItem('token', response.token);
        if (response.user) {
          localStorage.setItem('user', JSON.stringify(response.user));
        }
      }
      
      // Redirect to dashboard
      // Redirect to dashboard with hard reload to ensure cookies are processed
      window.location.href = '/student/dashboard';
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Google registration failed. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleFinalSubmit = async () => {
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name,
          email: email.trim().toLowerCase(),
          password,
          phone,
          telegramUsername: telegramId.replace(/^@/, ''),
          preferredCategories,
          profileImage,
          referralCode,
          marketingConsent,
        }),
      });

      const data = (await response.json()) as { error?: string, message?: string, errors?: Record<string, string[]>, token?: string };

      if (!response.ok) {
        // Handle Laravel validation errors specifically
        if (data.errors) {
          const firstError = Object.values(data.errors)[0][0];
          setError(firstError);
        } else {
          setError(data.error ?? data.message ?? 'Registration failed. Please try again.');
        }
        return;
      }

      if (data.token) localStorage.setItem('token', data.token);
      localStorage.setItem('preferredCategories', JSON.stringify(preferredCategories));

      setSuccessMessage('Registration successful! Welcome to Ofijan!');
      setTimeout(() => {
        window.location.href = '/student/dashboard';
      }, 2000);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const { totalExams, totalGamingQuestions } = resourceStats;

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12 relative overflow-hidden font-sans">
      {/* Background decoration - Clean and subtle */}
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-48 -left-48 w-[32rem] h-[32rem] bg-[#594fb6]/5 rounded-full blur-[100px]"></div>
        <div className="absolute -bottom-48 -right-48 w-[32rem] h-[32rem] bg-[#594fb6]/10 rounded-full blur-[100px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(#594fb608_1px,transparent_1px)] [background-size:32px_32px] opacity-40"></div>
      </div>
      
      <div className="w-full max-w-2xl relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300 overflow-hidden">
              <img 
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ofijan-logo-pD6vXy8yXy8yXy8y.png" 
                alt="Ofijan Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-2xl font-bold text-gray-900 tracking-tight">Ofijan</span>
          </Link>
        </div>

        {/* Progress Indicator - Modern & Clean */}
        <div className="mb-10 max-w-xs mx-auto">
          <div className="flex items-center justify-between relative">
            {/* Background Line */}
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-100 -translate-y-1/2 z-0"></div>
            {/* Active Line */}
            <div 
              className="absolute top-1/2 left-0 h-0.5 bg-[#594fb6] -translate-y-1/2 z-0 transition-all duration-500"
              style={{ width: step === 1 ? '0%' : '100%' }}
            ></div>

            {/* Step 1 */}
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                step >= 1 ? 'bg-[#594fb6] text-white shadow-lg' : 'bg-white text-gray-400 border-2 border-gray-100'
              }`}>
                {step > 1 ? <CheckCircle className="w-5 h-5" /> : '1'}
              </div>
              <span className={`text-[10px] uppercase tracking-widest font-bold ${step >= 1 ? 'text-[#594fb6]' : 'text-gray-400'}`}>Profile</span>
            </div>

            {/* Step 2 */}
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                step >= 2 ? 'bg-[#594fb6] text-white shadow-lg' : 'bg-white text-gray-400 border-2 border-gray-100'
              }`}>
                {showResourceCount ? <CheckCircle className="w-5 h-5" /> : '2'}
              </div>
              <span className={`text-[10px] uppercase tracking-widest font-bold ${step >= 2 ? 'text-[#594fb6]' : 'text-gray-400'}`}>Interests</span>
            </div>
          </div>
        </div>

        {/* Register Card - White & Premium */}
        <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-[0_20px_60px_rgba(0,0,0,0.04)] border border-gray-50">
          {/* Success Message */}
          {successMessage && (
            <div className="mb-6 rounded-2xl bg-green-50 px-5 py-4 text-sm text-green-600 flex items-center gap-3 border border-green-100 animate-in fade-in slide-in-from-top-4 duration-300">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span className="font-semibold">{successMessage}</span>
            </div>
          )}
          
          {/* Error Message */}
          {error && (
            <div className="mb-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-600 flex items-center gap-3 border border-red-100 animate-in fade-in slide-in-from-top-4 duration-300">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="font-semibold">{error}</span>
            </div>
          )}

          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="text-center mb-10">
                <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Create Account</h1>
                <p className="text-gray-500 font-medium">Join 10k+ students on their path to success</p>
              </div>

              <form onSubmit={handleStep1Submit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Full Name</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                        <User className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={`w-full pl-12 pr-4 py-4 bg-gray-50 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all ${
                          formErrors.name ? 'border-red-200' : 'border-gray-100'
                        }`}
                        placeholder="Abebe Kebede"
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Email Address</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                        <Mail className="w-5 h-5" />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full pl-12 pr-4 py-4 bg-gray-50 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all ${
                          formErrors.email ? 'border-red-200' : 'border-gray-100'
                        }`}
                        placeholder="name@example.com"
                        required
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Phone Number</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                        <Phone className="w-5 h-5" />
                      </div>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={`w-full pl-12 pr-4 py-4 bg-gray-50 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all ${
                          formErrors.phone ? 'border-red-200' : 'border-gray-100'
                        }`}
                        placeholder="0911223344"
                        required
                      />
                    </div>
                  </div>

                  {/* Telegram ID */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Telegram Username</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                        <MessageCircle className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        value={telegramId}
                        onChange={(e) => setTelegramId(e.target.value)}
                        className={`w-full pl-12 pr-4 py-4 bg-gray-50 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all ${
                          formErrors.telegramId ? 'border-red-200' : 'border-gray-100'
                        }`}
                        placeholder="@username"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Password */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Password</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                        <Lock className="w-5 h-5" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full pl-12 pr-12 py-4 bg-gray-50 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all ${
                          formErrors.password ? 'border-red-200' : 'border-gray-100'
                        }`}
                        placeholder="••••••••"
                        required
                        minLength={8}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#594fb6] transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {/* Password strength indicator */}
                    {password && (
                      <div className="px-1 space-y-1.5">
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((level) => (
                            <div
                              key={level}
                              className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                                level <= passwordStrength
                                  ? passwordStrength <= 2 ? 'bg-red-400' : passwordStrength <= 3 ? 'bg-yellow-400' : 'bg-green-500'
                                  : 'bg-gray-100'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Strength: {passwordStrength <= 2 ? 'Weak' : passwordStrength <= 3 ? 'Fair' : 'Excellent'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700 ml-1">Confirm Password</label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                        <Lock className="w-5 h-5" />
                      </div>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={`w-full pl-12 pr-12 py-4 bg-gray-50 border rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all ${
                          formErrors.confirmPassword ? 'border-red-200' : 'border-gray-100'
                        }`}
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Profile Picture Upload - Clean Design */}
                <div className="bg-gray-50/50 rounded-3xl p-6 border border-gray-100">
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative group">
                      <div className={`w-24 h-24 rounded-[2rem] border-4 border-white shadow-xl overflow-hidden bg-white flex items-center justify-center transition-all group-hover:scale-105 ${profileImage ? 'ring-2 ring-[#594fb6]/20' : ''}`}>
                        {profileImage ? (
                          <Image src={profileImage} alt="Profile" width={96} height={96} className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-8 h-8 text-gray-300" />
                        )}
                      </div>
                      <label htmlFor="profile-upload" className="absolute -bottom-1 -right-1 w-8 h-8 bg-[#594fb6] text-white rounded-xl shadow-lg flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                        <Upload className="w-4 h-4" />
                      </label>
                      <input id="profile-upload" type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </div>
                    <div className="text-center sm:text-left space-y-1">
                      <h4 className="text-sm font-bold text-gray-900">Profile Picture</h4>
                      <p className="text-xs font-medium text-gray-500 max-w-[200px]">Make your profile stand out with a photo (optional)</p>
                    </div>
                    <div className="sm:ml-auto w-full sm:w-auto">
                      <div className="relative group">
                        <Award className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-[#594fb6]" />
                        <input
                          type="text"
                          value={referralCode}
                          onChange={(e) => setReferralCode(e.target.value)}
                          className="w-full sm:w-48 pl-10 pr-4 py-3 bg-white border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] text-sm text-gray-900 placeholder-gray-400"
                          placeholder="Referral Code"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Terms and Policies */}
                <div className="space-y-3 px-1">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <div className="relative flex items-center mt-0.5">
                      <input type="checkbox" checked={agreeToTerms} onChange={(e) => setAgreeToTerms(e.target.checked)} className="peer sr-only" />
                      <div className={`w-5 h-5 border-2 rounded-md transition-all ${agreeToTerms ? 'bg-[#594fb6] border-[#594fb6]' : 'border-gray-200'}`}></div>
                      <CheckCircle className={`absolute inset-0 w-5 h-5 text-white scale-0 transition-transform ${agreeToTerms ? 'scale-75' : ''}`} />
                    </div>
                    <span className="text-xs font-medium text-gray-500 group-hover:text-gray-900">
                      I agree to the <Link href="/terms" className="text-[#594fb6] font-bold">Terms</Link> and <Link href="/privacy" className="text-[#594fb6] font-bold">Privacy Policy</Link>
                    </span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full py-5 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-[1.5rem] font-bold transition-all shadow-[0_15px_30px_rgba(89,79,182,0.2)] hover:shadow-[0_20px_40px_rgba(89,79,182,0.3)] active:scale-[0.98] flex items-center justify-center gap-3"
                >
                  <span>Continue to Interests</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                {/* OAuth Link */}
                <div className="text-center">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">or sign up with</p>
                  <div className="flex justify-center gap-4">
                    <button type="button" onClick={handleGoogleRegister} className="w-full flex items-center justify-center gap-3 py-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:border-[#594fb6] transition-all font-bold text-gray-700">
                      <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                      Google
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {step === 2 && !showResourceCount && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="text-center mb-10">
                <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Your Interests</h1>
                <p className="text-gray-500 font-medium">Customize your learning experience</p>
              </div>

              <form onSubmit={handleStep2Submit} className="space-y-8">
                <div className="grid grid-cols-2 gap-4">
                  {examCategories.map((category) => (
                    <button
                      key={category.name}
                      type="button"
                      onClick={() => handleCategoryToggle(category)}
                      className={`relative p-6 rounded-[2rem] border-2 transition-all group overflow-hidden ${
                        preferredCategories.includes(category.name)
                          ? 'border-[#594fb6] bg-[#594fb6] shadow-xl shadow-[#594fb6]/20'
                          : 'border-gray-100 bg-gray-50/50 hover:border-[#594fb6]/50'
                      }`}
                    >
                      <div className="relative z-10 flex flex-col items-center gap-3">
                        <span className="text-3xl">{category.icon}</span>
                        <div className="text-center">
                          <p className={`font-bold text-sm ${preferredCategories.includes(category.name) ? 'text-white' : 'text-gray-900'}`}>{category.name}</p>
                          <p className={`text-[10px] mt-1 ${preferredCategories.includes(category.name) ? 'text-white/70' : 'text-gray-400'}`}>{category.description}</p>
                        </div>
                      </div>
                      {preferredCategories.includes(category.name) && (
                        <div className="absolute top-3 right-3">
                          <div className="w-5 h-5 bg-white text-[#594fb6] rounded-full flex items-center justify-center">
                            <CheckCircle className="w-3 h-3" />
                          </div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                <div className="bg-[#594fb6]/5 rounded-3xl p-6 border border-[#594fb6]/10 flex items-start gap-4">
                  <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5 text-[#594fb6]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 mb-1">Why personalize?</h4>
                    <p className="text-xs font-medium text-gray-500">We use your interests to suggest the best exams and provide real-time updates for your grade level.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button type="button" onClick={() => setStep(1)} className="flex-1 py-4 bg-white border border-gray-100 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition-all">
                    Back
                  </button>
                  <button type="submit" className="flex-[2] py-4 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-2xl font-bold shadow-lg shadow-[#594fb6]/20 transition-all">
                    Show Available Resources
                  </button>
                </div>
              </form>
            </div>
          )}

          {step === 2 && showResourceCount && (
            <div className="animate-in zoom-in-95 duration-500">
              <div className="text-center mb-10">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-50 text-green-500 rounded-[1.5rem] mb-6">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h1 className="text-3xl font-extrabold text-gray-900 mb-2">You&apos;re All Set!</h1>
                <p className="text-gray-500 font-medium">Look at what we have waiting for you</p>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-8">
                <div className="bg-blue-50 rounded-[2rem] p-8 text-center border border-blue-100">
                  <div className="text-4xl font-black text-blue-600 mb-1">{totalExams}</div>
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Active Exams</div>
                </div>
                <div className="bg-[#594fb6]/5 rounded-[2rem] p-8 text-center border border-[#594fb6]/10">
                  <div className="text-4xl font-black text-[#594fb6] mb-1">{totalGamingQuestions}</div>
                  <div className="text-[10px] font-bold text-[#594fb6]/50 uppercase tracking-widest">Practice Qs</div>
                </div>
              </div>

              <div className="flex gap-4">
                <button type="button" onClick={() => setShowResourceCount(false)} className="flex-1 py-4 bg-white border border-gray-100 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition-all">
                  Edit Selection
                </button>
                <button 
                  onClick={handleFinalSubmit} 
                  disabled={isLoading}
                  className="flex-[2] py-4 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-2xl font-bold shadow-lg shadow-[#594fb6]/20 transition-all flex items-center justify-center gap-3"
                >
                  {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Complete Registration'}
                </button>
              </div>
            </div>
          )}

          {/* Footer Link */}
          <div className="mt-10 text-center pt-8 border-t border-gray-50">
            <p className="text-gray-500 font-medium text-sm">
              Already have an account?{' '}
              <Link href="/login" className="text-[#594fb6] font-bold hover:underline">
                Sign in instead
              </Link>
            </p>
          </div>
        </div>

        {/* Support Link */}
        <div className="mt-8 text-center flex flex-col items-center gap-4">
          <div className="flex items-center gap-4 text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">
            <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-green-500" /> Secure</span>
            <span className="w-1 h-1 bg-gray-200 rounded-full"></span>
            <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-yellow-500" /> Instant Access</span>
            <span className="w-1 h-1 bg-gray-200 rounded-full"></span>
            <span className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded-sm overflow-hidden flex items-center justify-center">
                <img 
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ofijan-logo-pD6vXy8yXy8yXy8y.png" 
                  alt="Logo" 
                  className="w-full h-full object-contain"
                />
              </div>
              10K+ Happy Users
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

