"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, CheckCircle, ArrowRight, AlertCircle, Sparkles, User } from 'lucide-react';
import { useState, useEffect } from 'react';
// Adjust this import based on your actual project structure
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();
  
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  
  // Redirect immediately if already logged in
  useEffect(() => {
    if (auth?.user) {
      router.replace(auth.user.is_premium ? '/student/premium/dashboard' : '/student/dashboard');
    }
  }, [auth, router]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');

  // Load remembered email on mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('remembered_email');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setGoogleError('');
    
    try {
      // 1. Fetch the Google OAuth target URL from your Laravel backend
      const res = await fetch(`${API_URL}/api/v1/auth/google`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });
      
      const data = await res.json();
      
      if (!res.ok || !data.data?.url) {
        throw new Error(data.message || 'Failed to initialize Google login.');
      }

      const googleUrl = data.data.url;

      // 2. Open the popup with the actual Google URL
      const width = 500;
      const height = 600;
      const left = (window.screen.width - width) / 2;
      const top = (window.screen.height - height) / 2;
      
      const popup = window.open(
        googleUrl,
        'google-auth',
        `width=${width},height=${height},left=${left},top=${top}`
      );
      
      if (!popup) {
        setIsGoogleLoading(false);
        setGoogleError('Popup blocked. Please allow popups for this site.');
        return;
      }

      // 3. Monitor the popup using postMessage
      const messageHandler = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'GOOGLE_AUTH_SUCCESS') {
          const token = event.data.token;
          if (token) {
            localStorage.setItem('token', token);
            
            // Create a minimal user object if profile fetch fails
            const fallbackUser = {
              id: 'temp',
              name: 'User',
              email: 'user@example.com',
              role: 'student',
              is_premium: false
            };
            
            // Try to fetch user data, but if it fails, still proceed with fallback
            (async () => {
              try {
                const userRes = await fetch('http://localhost:8000/api/profile', {
                  headers: { Authorization: `Bearer ${token}` },
                });
                
                if (userRes.ok) {
                  const userData = await userRes.json();
                  const user = userData.user || userData.data || userData;
                  if (user) {
                    localStorage.setItem('user', JSON.stringify(user));
                    auth.login(token, user);
                    router.replace('/student/dashboard');
                    return;
                  }
                }
              } catch (err) {
                console.error('Failed to fetch user data:', err);
              }
              
              // Use fallback user if profile fetch fails
              localStorage.setItem('user', JSON.stringify(fallbackUser));
              auth.login(token, fallbackUser);
              router.replace('/student/dashboard');
            })();
          }
          window.removeEventListener('message', messageHandler);
          popup?.close();
        } else if (event.data.type === 'GOOGLE_AUTH_ERROR') {
          setGoogleError(event.data.error || 'Google authentication failed');
          window.removeEventListener('message', messageHandler);
          popup?.close();
          setIsGoogleLoading(false);
        }
      };

      window.addEventListener('message', messageHandler);

      // Check if popup was closed manually
      const checkPopup = setInterval(() => {
        if (!popup || popup.closed) {
          clearInterval(checkPopup);
          window.removeEventListener('message', messageHandler);
          setIsGoogleLoading(false);
        }
      }, 1000);

    } catch (err: any) {
      console.error(err);
      setGoogleError(err.message || 'Could not connect to Google authentication.');
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (!auth) {
        setError('Auth system not initialized.');
        setIsLoading(false);
        return;
    }

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          remember_me: rememberMe,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || data.error || 'Login failed. Please try again.');
        return;
      }

      if (data.token && data.user) {
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        } else {
          localStorage.removeItem('remembered_email');
        }
        
        auth.login(data.token, data.user);

        const isPremium = data.user.is_premium || false;
        if (isPremium) {
          router.replace('/student/premium/dashboard');
        } else {
          router.replace('/student/dashboard');
        }
      } else {
          setError('Invalid response structure from server.');
      }
    } catch (err) {
      console.error(err);
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Don't render anything while checking auth state
  if (auth?.user) {
    return null;
  }

  return (
    // Main Container: Dark background, full height
    <div className="h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900 flex items-start justify-center overflow-hidden relative pt-0 p-4 lg:p-0">
      
      {/* Logo Background Pattern */}
      <div className="absolute inset-0 opacity-4">
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
          {[...Array(64)].map((_, i) => {
            const sizes = ['w-16 h-16', 'w-20 h-20', 'w-24 h-24'];
            const size = sizes[i % sizes.length];
            const opacities = ['opacity-60', 'opacity-80', 'opacity-100'];
            const opacity = opacities[i % opacities.length];
            return (
              <div key={i} className="flex items-center justify-center">
                <img 
                  src="/images/olml.png" 
                  alt="Ofijan Logo Background" 
                  className={`${size} object-contain ${opacity}`}
                  style={{
                    animation: 'bubble 3s ease-in-out infinite',
                    animationDelay: `${(i * 0.1)}s`
                  }}
                />
              </div>
            );
          })}
        </div>
        <style>{`
          @keyframes bubble {
            0% {
              transform: translateY(20px) scale(0.9);
              opacity: 0;
            }
            50% {
              opacity: 1;
            }
            100% {
              transform: translateY(-20px) scale(1);
              opacity: 0;
            }
          }
        `}</style>
      </div>
      
      {/* Professional Background Pattern */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_left,rgba(89,79,182,0.05),transparent_50%)]" />
        <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(ellipse_at_bottom_right,rgba(65,105,225,0.05),transparent_50%)]" />
        {/* Subtle dot pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(89,79,182,0.03)_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>

      {/* Content Grid: Splits Branding (Left) and Form (Right) on lg screens */}
      <div className="w-full max-w-7xl mx-auto z-10 grid grid-cols-1 lg:grid-cols-[40%_60%] gap-8 lg:gap-16 items-start pt-0">
        
        {/* --- LEFT PANEL: Branding (Matches Image) --- */}
        <div className="hidden lg:flex flex-col items-center lg:items-start text-center lg:text-left gap-4 p-2 ml-10 mt-40">
          <Link href="/" className="inline-flex items-center gap-4 group">
            <div className="relative w-16 h-16 rounded-xl flex items-center justify-center bg-white border border-gray-200 shadow-md group-hover:shadow-lg transition-all duration-300">
                 <Image
                  src="/images/olml.png"
                  alt="Ofijan Logo"
                  width={48}
                  height={48}
                  className="object-contain"
                  priority
                />
            </div>
            <span className="text-4xl font-bold tracking-tight text-gray-900 group-hover:text-[#594fb6] transition-colors duration-300">Ofijan</span>
          </Link>
          
          <div className="space-y-2 max-w-lg hidden lg:block">
            <h3 className="text-2xl md:text-3xl font-bold leading-tight text-gray-900">
              Welcome back
            </h3>
            <p className="text-base text-gray-600 leading-relaxed">
              Sign in to access your personalized learning dashboard and continue your educational journey.
            </p>
          </div>
        </div>

        {/* --- RIGHT PANEL: The Login Card (Glassmorphism) --- */}
        <div className="bg-[#030303]/90 lg:rounded-l-lg pl-8 pr-8 pt-8 pb-0 shadow-xl shadow-gray-200/50 w-full max-w-lg mx-auto lg:max-w-none lg:pr-24 overflow-y-auto h-[100vh]">
          
          <div className="text-center mb-4">
            {/* Mobile: Show logo and welcome text */}
            <div className="lg:hidden flex flex-col items-center gap-3 mb-4">
              <div className="relative w-16 h-16 rounded-xl flex items-center justify-center bg-white border border-gray-200 shadow-md">
                <Image
                  src="/images/olml.png"
                  alt="Ofijan Logo"
                  width={48}
                  height={48}
                  className="object-contain"
                  priority
                />
              </div>
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-1">Welcome back</h3>
                <p className="text-sm text-gray-600">Sign in to access your dashboard</p>
              </div>
            </div>
            
            {/* Desktop: Show sign in heading */}
            <h2 className="hidden lg:block text-2xl font-bold text-white mb-2">Sign in to your account</h2>
            <p className="hidden lg:block text-sm text-gray-300">Enter your email and password below</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {googleError && (
              <div className="rounded-lg bg-red-900/30 border border-red-500/50 p-4 text-sm text-red-300 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="font-medium">{googleError}</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-red-900/30 border border-red-500/50 p-4 text-sm text-red-300 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-gray-200">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] text-white placeholder-gray-400 transition-colors text-sm bg-gray-800"
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="text-sm font-medium text-gray-200">
                  Password
                </label>
                <Link href="/forgot-password" className="text-sm text-blue-400 hover:text-blue-300 transition-colors font-medium">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-10 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] text-white placeholder-gray-400 transition-colors text-sm bg-gray-800"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <label htmlFor="rememberMe" className="flex items-center gap-3 cursor-pointer">
                <div className="relative flex items-center">
                  <input 
                    id="rememberMe"
                    type="checkbox" 
                    checked={rememberMe} 
                    onChange={(e) => setRememberMe(e.target.checked)} 
                    className="peer sr-only" 
                  />
                  <div className="w-4 h-4 border border-gray-500 rounded bg-gray-800 peer-checked:bg-[#594fb6] peer-checked:border-[#594fb6] transition-all" />
                  <CheckCircle className="absolute inset-0 w-4 h-4 text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none" strokeWidth={3} />
                </div>
                <span className="text-sm text-gray-300">Remember me</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-lg font-semibold text-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Sign in</span>
              )}
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-[#030303]/80 text-gray-400">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading}
              className="w-full flex items-center justify-center gap-3 py-2 px-4 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg font-semibold text-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isGoogleLoading ? (
                <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
              ) : (
                <>
                  <div className="w-5 h-5 flex items-center justify-center">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                  </div>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-4 pt-3 border-t border-gray-700">
            <p className="text-center text-sm text-gray-300">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-blue-400 font-semibold hover:text-blue-300 transition-colors">
                Sign up for free
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}