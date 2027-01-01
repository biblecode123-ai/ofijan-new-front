"use client";

import { Suspense } from "react";

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { trackLogin, trackSignUp } from '@shared/lib/analytics';

function AuthSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Completing authentication...');
  // Process once: removing the query below updates useSearchParams.
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const code = searchParams.get('code');
    const legacyToken = searchParams.get('token');
    const error = searchParams.get('error');
    const authAction = searchParams.get('auth_action') || 'login';

    // Remove one-time credentials from the address bar before making requests.
    if (window.location.search) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }

    const reportError = (reason: string) => {
      setStatus('error');
      setMessage(reason);
      if (window.opener) {
        window.opener.postMessage({
          type: 'GOOGLE_AUTH_ERROR',
          error: reason,
        }, window.location.origin);
      }
      setTimeout(() => window.close(), 2000);
    };

    const completeLogin = async () => {
      try {
        let token = legacyToken;

        if (code) {
          const response = await fetch('/api/v1/auth/google/exchange', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
            },
            credentials: 'include',
            cache: 'no-store',
            body: JSON.stringify({ code }),
          });

          const payload = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(payload?.message || 'Google sign-in code is invalid or expired. Please try again.');
          }

          const data = payload?.data ?? payload;
          token = data?.token ?? data?.access_token ?? null;
        }

        if (!token) {
          throw new Error('Google authentication returned no valid session. Please try again.');
        }

        if (authAction === 'sign_up') trackSignUp('google');
        else trackLogin('google');

        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_AUTH_SUCCESS',
            token,
            auth_action: authAction,
          }, window.location.origin);
        }

        setStatus('success');
        setMessage('Authentication successful!');
        setTimeout(() => window.close(), 1000);
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Google authentication failed. Please try again.');
      }
    };

    if (error) {
      reportError(error);
      return;
    }

    if (code || legacyToken) {
      void completeLogin();
      return;
    }

    reportError('No Google sign-in code provided. Please try again.');
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#594fb6] to-[#4a409d]">
      <div className="text-white text-center" role="status" aria-live="polite">
        {status === 'loading' && (
          <>
            <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-lg">{message}</p>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-[#52c41a] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-lg">{message}</p>
            <p className="text-sm text-white/70 mt-2">This window will close automatically...</p>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-[#ff4d4f] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <p className="text-lg">{message}</p>
            <p className="text-sm text-white/70 mt-2">This window will close automatically...</p>
          </>
        )}
      </div>
    </div>
  );
}

// useSearchParams() needs a Suspense boundary of its own now that the root
// loading screen is gone (it was the only boundary before).
export default function AuthSuccess() {
  return (
    <Suspense fallback={null}>
      <AuthSuccessContent />
    </Suspense>
  );
}
