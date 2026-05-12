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
    { name: 'General Knowledge', icon: '📚', description: 'Test your general knowledge' },
    { name: 'Grade 6', icon: '🎒', description: 'Elementary school level exams' },
    { name: 'Grade 8', icon: '📖', description: 'Middle school level exams' },
    { name: 'Grade 12', icon: '🎓', description: 'High school level exams' },
    { name: 'Mock Exam', icon: '📝', description: 'Practice mock exams' },
    { name: 'Exit Exam', icon: '🚪', description: 'University entrance exams' },
    { name: 'Model Exam', icon: '📋', description: 'Model examination papers' },
    { name: 'CoC', icon: '🏢', description: 'Certificate of Competence' },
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
    if (!email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Invalid email format';
    
    if (!phone.trim()) errors.phone = 'Phone number is required';
    else if (!/^\d{10,15}$/.test(phone.replace(/[^\d]/g, ''))) errors.phone = 'Invalid phone number';
    
    if (!telegramId.trim()) errors.telegramId = 'Telegram username is required';
    if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    else if (passwordStrength < 3) errors.password = 'Password is too weak';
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
      router.push('/student/dashboard');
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
          telegramUsername: telegramId,
          preferredCategories,
          profileImage,
          referralCode,
          marketingConsent,
        }),
      });

      const data = (await response.json()) as { error?: string, token?: string };

      if (!response.ok) {
        setError(data.error ?? 'Registration failed. Please try again.');       
        return;
      }

      if (data.token) localStorage.setItem('token', data.token);
      localStorage.setItem('preferredCategories', JSON.stringify(preferredCategories));

      setSuccessMessage('Registration successful! Welcome to Ofijan!');
      setTimeout(() => {
        router.push('/student/dashboard');
      }, 2000);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const { totalExams, totalGamingQuestions } = resourceStats;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-72 h-72 bg-[#594fb6]/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>
      
      <div className="w-full max-w-2xl relative z-10">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center gap-2 mb-8 group">
          <div className="w-12 h-12 bg-gradient-to-br from-[#594fb6] to-[#4a409d] rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
            <Trophy className="w-7 h-7 text-white" />
          </div>
          <span className="text-3xl font-bold text-white group-hover:text-[#594fb6] transition-colors">Ofijan</span>
        </Link>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${
              step >= 1 ? 'bg-[#594fb6] text-white' : 'bg-gray-600 text-gray-400'
            }`}>
              1
            </div>
            <div className={`h-1 w-16 ${step >= 2 ? 'bg-[#594fb6]' : 'bg-gray-600'}`}></div>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${
              step >= 2 ? 'bg-[#594fb6] text-white' : 'bg-gray-600 text-gray-400'
            }`}>
              2
            </div>
          </div>
          <div className="flex items-center justify-center gap-16 mt-2">
            <span className={`text-xs ${step >= 1 ? 'text-[#594fb6]' : 'text-gray-500'}`}>
              Basic Info
            </span>
            <span className={`text-xs ${step >= 2 ? 'text-[#594fb6]' : 'text-gray-500'}`}>
              Preferences
            </span>
          </div>
        </div>

        {/* Register Card */}
        <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 shadow-2xl border border-white/20">
          {/* Success Message */}
          {successMessage && (
            <div className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-400 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              {successMessage}
            </div>
          )}
          
          {/* Error Message */}
          {error && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          {step === 1 && (
            <>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">Create Account</h1>
                <p className="text-gray-300">Start your learning journey today</p>
              </div>

              <form onSubmit={handleStep1Submit} className="space-y-5">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Full Name
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-colors" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`w-full pl-10 pr-4 py-3 bg-white/10 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-white placeholder-gray-400 transition-all group-hover:bg-white/15 ${
                        formErrors.name ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="Abebe Kebede"
                      required
                    />
                    {name && !formErrors.name && (
                      <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-400" />
                    )}
                  </div>
                  {formErrors.name && (
                    <p className="mt-1 text-xs text-red-400">{formErrors.name}</p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Email Address
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-colors" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`w-full pl-10 pr-4 py-3 bg-white/10 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-white placeholder-gray-400 transition-all group-hover:bg-white/15 ${
                        formErrors.email ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="you@example.com"
                      required
                    />
                    {email && !formErrors.email && (
                      <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-400" />
                    )}
                  </div>
                  {formErrors.email && (
                    <p className="mt-1 text-xs text-red-400">{formErrors.email}</p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Phone Number
                  </label>
                  <div className="relative group">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-colors" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={`w-full pl-10 pr-4 py-3 bg-white/10 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-white placeholder-gray-400 transition-all group-hover:bg-white/15 ${
                        formErrors.phone ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="0912345678"
                      required
                    />
                    {phone && !formErrors.phone && (
                      <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-400" />
                    )}
                  </div>
                  {formErrors.phone && (
                    <p className="mt-1 text-xs text-red-400">{formErrors.phone}</p>
                  )}
                </div>

                {/* Telegram ID */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Telegram Username
                  </label>
                  <div className="relative group">
                    <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-colors" />
                    <input
                      type="text"
                      value={telegramId}
                      onChange={(e) => setTelegramId(e.target.value)}
                      className={`w-full pl-10 pr-4 py-3 bg-white/10 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-white placeholder-gray-400 transition-all group-hover:bg-white/15 ${
                        formErrors.telegramId ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="@your_telegram"
                      required
                    />
                    {telegramId && !formErrors.telegramId && (
                      <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-400" />
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    We&apos;ll send you exam updates and notifications via Telegram
                  </p>
                  {formErrors.telegramId && (
                    <p className="mt-1 text-xs text-red-400">{formErrors.telegramId}</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Password
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-colors" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`w-full pl-10 pr-12 py-3 bg-white/10 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-white placeholder-gray-400 transition-all group-hover:bg-white/15 ${
                        formErrors.password ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="••••••••"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#594fb6] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {/* Password strength indicator */}
                  {password && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((level) => (
                          <div
                            key={level}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                              level <= passwordStrength
                                ? passwordStrength <= 2
                                  ? 'bg-red-400'
                                  : passwordStrength <= 3
                                  ? 'bg-yellow-400'
                                  : 'bg-green-400'
                                : 'bg-gray-600'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-gray-400">
                        {passwordStrength <= 2
                          ? 'Weak password'
                          : passwordStrength <= 3
                          ? 'Fair password'
                          : 'Strong password'}
                      </p>
                    </div>
                  )}
                  {formErrors.password && (
                    <p className="mt-1 text-xs text-red-400">{formErrors.password}</p>
                  )}
                </div>

                {/* Profile Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Profile Picture (Optional)
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="relative group">
                      {profileImage ? (
                        <Image 
                          src={profileImage} 
                          alt="Profile" 
                          width={80}
                          height={80}
                          className="w-20 h-20 rounded-full object-cover border-2 border-[#594fb6]"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-white/10 border-2 border-gray-600 flex items-center justify-center group-hover:border-[#594fb6] transition-colors">
                          <Camera className="w-8 h-8 text-gray-400 group-hover:text-[#594fb6] transition-colors" />
                        </div>
                      )}
                      <label 
                        htmlFor="profile-upload" 
                        className="absolute inset-0 w-20 h-20 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Upload className="w-6 h-6 text-white" />
                      </label>
                      <input
                        id="profile-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-300">Upload a profile picture</p>
                      <p className="text-xs text-gray-400">JPG, PNG or GIF (max 2MB)</p>
                    </div>
                  </div>
                </div>

                {/* Referral Code */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Referral Code (Optional)
                  </label>
                  <div className="relative group">
                    <Award className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-colors" />
                    <input
                      type="text"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-white/10 border border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-white placeholder-gray-400 transition-all group-hover:bg-white/15"
                      placeholder="Enter referral code"
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Get benefits when you refer friends!
                  </p>
                </div>

                {/* Terms and Marketing */}
                <div className="space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      checked={agreeToTerms}
                      onChange={(e) => setAgreeToTerms(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-400 text-[#594fb6] focus:ring-[#594fb6] focus:ring-2 mt-1 group-hover:border-[#594fb6] transition-colors" 
                    />
                    <span className="text-sm text-gray-300 group-hover:text-white transition-colors">
                      I agree to the{' '}
                      <Link href="/terms" className="text-[#594fb6] hover:text-[#4a409d] underline">
                        Terms and Conditions
                      </Link>
                      {' '}and{' '}
                      <Link href="/privacy" className="text-[#594fb6] hover:text-[#4a409d] underline">
                        Privacy Policy
                      </Link>
                    </span>
                  </label>
                  {formErrors.agreeToTerms && (
                    <p className="text-xs text-red-400">{formErrors.agreeToTerms}</p>
                  )}
                  
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      checked={marketingConsent}
                      onChange={(e) => setMarketingConsent(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-400 text-[#594fb6] focus:ring-[#594fb6] focus:ring-2 mt-1 group-hover:border-[#594fb6] transition-colors" 
                    />
                    <span className="text-sm text-gray-300 group-hover:text-white transition-colors">
                      I agree to receive marketing emails and notifications
                    </span>
                  </label>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Confirm Password
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-colors" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`w-full pl-10 pr-12 py-3 bg-white/10 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-white placeholder-gray-400 transition-all group-hover:bg-white/15 ${
                        formErrors.confirmPassword ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#594fb6] transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                    {confirmPassword && password === confirmPassword && (
                      <CheckCircle className="absolute right-12 top-1/2 -translate-y-1/2 w-5 h-5 text-green-400" />
                    )}
                  </div>
                  {formErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-red-400">{formErrors.confirmPassword}</p>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-gradient-to-r from-[#594fb6] to-[#4a409d] hover:from-[#6b5fc7] hover:to-[#4a409d] text-white rounded-xl font-semibold transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                >
                  Continue to Preferences
                </button>

                {/* OAuth Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-600" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-transparent text-gray-400">Or continue with</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleGoogleRegister}
                    disabled={isGoogleLoading}
                    className="py-3 bg-white/10 hover:bg-white/20 border border-gray-600 text-white rounded-xl font-semibold transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span className="text-xs">Google</span>
                  </button>
                  <button
                    type="button"
                    className="py-3 bg-white/10 hover:bg-white/20 border border-gray-600 text-white rounded-xl font-semibold transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Github className="w-4 h-4" />
                    <span className="text-xs">GitHub</span>
                  </button>
                </div>
              </form>
            </>
          )}

          {step === 2 && !showResourceCount && (
            <>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">Select Your Interests</h1>
                <p className="text-gray-300">Choose exam categories you want to focus on</p>
              </div>

              <form onSubmit={handleStep2Submit} className="space-y-6">
                {/* Category Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-3">
                    Exam Categories ({preferredCategories.length} selected)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {examCategories.map((category) => (
                      <button
                        key={category.name}
                        type="button"
                        onClick={() => handleCategoryToggle(category)}
                        className={`p-4 rounded-xl border-2 font-medium text-sm transition-all transform hover:scale-105 ${
                          preferredCategories.includes(category.name)
                            ? 'border-[#594fb6] bg-[#594fb6] text-white shadow-lg'
                            : 'border-gray-600 bg-white/10 text-gray-300 hover:border-[#594fb6] hover:bg-white/20'
                        }`}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-2xl">{category.icon}</span>
                          <span className="text-center font-medium">{category.name}</span>
                          <span className="text-xs opacity-75 text-center">{category.description}</span>
                          {preferredCategories.includes(category.name) && (
                            <CheckCircle className="w-4 h-4" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 mt-3">
                    Select at least one category to personalize your experience
                  </p>
                </div>

                {/* Info Box */}
                <div className="bg-[#594fb6]/10 border border-[#594fb6]/30 rounded-xl p-4">
                  <h3 className="font-semibold text-[#594fb6] mb-2 flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    Why select categories?
                  </h3>
                  <ul className="space-y-1 text-sm text-[#594fb6]">
                    <li>• Get personalized exam recommendations</li>
                    <li>• Receive notifications for new content in your interests</li>
                    <li>• Track your progress by category</li>
                  </ul>
                </div>

                {/* Navigation Buttons */}
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 px-4 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all border border-gray-600"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-[#594fb6] to-[#4a409d] hover:from-[#6b5fc7] hover:to-[#4a409d] text-white rounded-xl font-semibold transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                  >
                    Show Available Resources
                  </button>
                </div>
              </form>
            </>
          )}

          {step === 2 && showResourceCount && (
            <>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">
                  Your Learning Resources
                </h1>
                <p className="text-gray-300">Based on your selected categories</p>
              </div>

              {/* Resource Count Cards */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Target className="w-6 h-6" />
                    <span className="text-blue-100 text-sm">Exams Available</span>
                  </div>
                  <div className="text-4xl font-bold">{totalExams}</div>
                </div>
                <div className="bg-gradient-to-br from-[#594fb6] to-[#4a409d] rounded-xl p-6 text-white shadow-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <Zap className="w-6 h-6" />
                    <span className="text-white/70 text-sm">Gaming Questions</span>
                  </div>
                  <div className="text-4xl font-bold">{totalGamingQuestions}</div>
                </div>
              </div>

              {/* Selected Categories */}
              <div className="bg-white/10 rounded-xl p-6 mb-6 border border-white/20">
                <h3 className="font-semibold text-white mb-3">Your Selected Categories:</h3>
                <div className="flex flex-wrap gap-2">
                  {preferredCategories.map((category) => (
                    <span
                      key={category}
                      className="px-3 py-1 bg-[#594fb6] text-white rounded-full text-sm font-medium"
                    >
                      {category}
                    </span>
                  ))}
                </div>
              </div>

              {/* Success Message */}
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-6 h-6 text-green-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-green-400 mb-1">
                      Great! You&apos;re all set
                    </p>
                    <p className="text-sm text-green-300">
                      We&apos;ll notify you via email and Telegram when new exams and resources 
                      are added to your selected categories.
                    </p>
                  </div>
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowResourceCount(false)}
                  className="flex-1 py-3 px-4 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all border border-gray-600"
                >
                  Edit Preferences
                </button>
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={isLoading}
                  className="flex-1 py-3 px-4 bg-gradient-to-r from-[#594fb6] to-[#4a409d] hover:from-[#6b5fc7] hover:to-[#4a409d] disabled:opacity-60 text-white rounded-xl font-semibold transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Creating Account...
                    </span>
                  ) : (
                    'Complete Registration'
                  )}
                </button>
              </div>
            </>
          )}

          {/* Login Link */}
          <div className="mt-8 text-center">
            <p className="text-gray-300">
              Already have an account?{' '}
              <Link href="/login" className="text-[#594fb6] hover:text-[#6b5fc7] font-semibold transition-colors inline-flex items-center gap-1 group">
                <span>Sign in</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
            </p>
          </div>

          {/* Trust Indicators */}
          <div className="mt-6 pt-6 border-t border-gray-700">
            <div className="flex items-center justify-center gap-4 text-xs text-gray-400">
              <div className="flex items-center gap-1">
                <Shield className="w-3 h-3" />
                <span>Secure</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                <span>Verified</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

