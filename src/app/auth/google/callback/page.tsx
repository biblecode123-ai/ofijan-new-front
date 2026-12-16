"use client";

import { useEffect, useRef, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Completing authentication...');
  // Process the response once: removing the query below updates
  // useSearchParams, which would otherwise re-run this effect with no data.
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    // Check if we have URL parameters (from redirect)
    const error = searchParams.get('error');
    const success = searchParams.get('success');
    const userData = searchParams.get('user');
    const token = searchParams.get('token');
    const responseMessage = searchParams.get('message');

    // The sign-in token must not stay in the address bar, browser history or
    // anything that copies the URL: drop the query as soon as it is read.
    if (window.location.search) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }

    // If we have URL parameters, process them
    if (error || (success && userData && token)) {
      processUrlResponse(error, success, userData, token, responseMessage);
      return;
    }

    // If no URL parameters, check if we have a JSON response in the page content
    // This happens when the backend returns JSON instead of redirecting
    checkForJsonResponse();
  }, [searchParams, router]);

  const processUrlResponse = (error: string | null, success: string | null, userData: string | null, token: string | null, responseMessage: string | null) => {
    if (error) {
      setStatus('error');
      setMessage(error || 'Authentication failed');
      
      // Send error to opener and close
      if (window.opener) {
        window.opener.postMessage({
          type: 'GOOGLE_AUTH_ERROR',
          error: error || 'Authentication failed'
        }, window.location.origin);
      }
      
      setTimeout(() => {
        window.close();
      }, 2000);
      return;
    }

    if (success && userData && token) {
      setStatus('success');
      setMessage(responseMessage || 'Authentication successful!');
      
      try {
        const user = JSON.parse(decodeURIComponent(userData));
        
        // Store token in localStorage
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // Send success message to opener
        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_AUTH_SUCCESS',
            response: {
              message: responseMessage || 'Authentication successful',
              user,
              token
            }
          }, window.location.origin);
        }
        
        setTimeout(() => {
          window.close();
        }, 1000);
      } catch {
        setStatus('error');
        setMessage('Failed to process authentication data');
        
        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_AUTH_ERROR',
            error: 'Failed to process authentication data'
          }, window.location.origin);
        }
        
        setTimeout(() => {
          window.close();
        }, 2000);
      }
    } else {
      setStatus('error');
      setMessage('Invalid authentication response');
      
      if (window.opener) {
        window.opener.postMessage({
          type: 'GOOGLE_AUTH_ERROR',
          error: 'Invalid authentication response'
        }, window.location.origin);
      }
      
      setTimeout(() => {
        window.close();
      }, 2000);
    }
  };

  const checkForJsonResponse = () => {
    // Only reached when the URL carried no success/error params (they were
    // read, and stripped from the URL, in the effect above).
    {
      // Check if there's a response in session storage (set by backend middleware)
      const authResponse = sessionStorage.getItem('googleAuthResponse');
      if (authResponse) {
        try {
          const response = JSON.parse(authResponse);
          sessionStorage.removeItem('googleAuthResponse');
          
          if (response.user && response.token) {
            setStatus('success');
            setMessage(response.message || 'Authentication successful!');
            
            // Store token in localStorage
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));
            
            // Send success message to opener
            if (window.opener) {
              window.opener.postMessage({
                type: 'GOOGLE_AUTH_SUCCESS',
                response: response
              }, window.location.origin);
            }
            
            setTimeout(() => {
              window.close();
            }, 1000);
          } else {
            throw new Error('Invalid response data');
          }
        } catch {
          setStatus('error');
          setMessage('Failed to process authentication data');
          
          if (window.opener) {
            window.opener.postMessage({
              type: 'GOOGLE_AUTH_ERROR',
              error: 'Failed to process authentication data'
            }, window.location.origin);
          }
          
          setTimeout(() => {
            window.close();
          }, 2000);
        }
      } else {
        // No response found - this might be a direct JSON response
        // Try to read the page content
        const pageText = document.body.innerText;
        if (pageText.includes('"token":') && pageText.includes('"user":')) {
          try {
            const jsonMatch = pageText.match(/\{[^}]+\}/);
            if (jsonMatch) {
              const response = JSON.parse(jsonMatch[0]);
              if (response.user && response.token) {
                setStatus('success');
                setMessage(response.message || 'Authentication successful!');
                
                // Store token in localStorage
                localStorage.setItem('token', response.token);
                localStorage.setItem('user', JSON.stringify(response.user));
                
                // Send success message to opener
                if (window.opener) {
                  window.opener.postMessage({
                    type: 'GOOGLE_AUTH_SUCCESS',
                    response: response
                  }, window.location.origin);
                }
                
                setTimeout(() => {
                  window.close();
                }, 1000);
                return;
              }
            }
          } catch (e) {
            // JSON parse failed - continue to fallback
          }
        }
        
        // If we get here, we couldn't find any valid response
        setStatus('error');
        setMessage('Authentication response not found. Please try again.');
        
        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_AUTH_ERROR',
            error: 'Authentication response not found'
          }, window.location.origin);
        }
        
        setTimeout(() => {
          window.close();
        }, 2000);
      }
    }
  };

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

export default function GoogleCallback() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#594fb6] to-[#4a409d]">
        <div className="text-white text-center">
          <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg">Loading...</p>
        </div>
      </div>
    }>
      <GoogleCallbackContent />
    </Suspense>
  );
}
