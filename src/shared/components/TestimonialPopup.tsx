"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { claimAutoPopup } from '@shared/lib/popupBudget';
import {
  X,
  Star,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  SUPPORTED_EXAM_CATEGORIES,
  isRouteExcluded,
} from '../lib/feedbackService';
import type { PublicTestimonial } from '../lib/publicTestimonials';

const DISMISSAL_STORAGE_KEY = 'ofijan_testimonials_dismissed_until';
const COOLDOWN_DAYS = 7;
const ENGAGEMENT_DELAY_MS = 8000;

export function isDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const until = localStorage.getItem(DISMISSAL_STORAGE_KEY);
    if (!until) return false;
    return Date.now() < Number(until);
  } catch {
    return false;
  }
}

export function setDismissed(days = COOLDOWN_DAYS): void {
  if (typeof window === 'undefined') return;
  try {
    const expireTime = Date.now() + days * 24 * 60 * 60 * 1000;
    localStorage.setItem(DISMISSAL_STORAGE_KEY, String(expireTime));
  } catch {
    // Ignore storage errors
  }
}

export default function TestimonialPopup() {
  const pathname = usePathname();
  const { user, isLoggedIn } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<'testimonials' | 'form'>('testimonials');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  // Approved Exit Exam and GAT reviews from the backend; never a fixed list.
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>([]);

  // Form states
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState<string>(SUPPORTED_EXAM_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Check if reduced motion is requested
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Auto-fill user name if logged in
  useEffect(() => {
    if (user?.name && !displayName) {
      setDisplayName(user.name);
    }
  }, [user, displayName]);

  // Load published reviews (already filtered to the Exit Exam and GAT).
  useEffect(() => {
    let cancelled = false;
    fetch('/api/feedback')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.success && Array.isArray(data.data)) {
          setTestimonials(data.data as PublicTestimonial[]);
        }
      })
      .catch(() => {
        // No reviews to show; the popup then only opens from a button, on the form.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen to manual trigger event (e.g. from buttons on home page or footer)
  useEffect(() => {
    const handleOpen = (e?: Event) => {
      const customEvent = e as CustomEvent<{ view?: 'testimonials' | 'form' }>;
      // Tells the "Share your story" link the popup handled the click, so it
      // does not fall back to navigating to /student/testimony.
      customEvent?.preventDefault?.();
      setView(customEvent?.detail?.view || 'testimonials');
      setIsOpen(true);
    };

    window.addEventListener('open-testimonial-popup', handleOpen);
    window.addEventListener('open-feedback-form', () => {
      setView('form');
      setIsOpen(true);
    });

    return () => {
      window.removeEventListener('open-testimonial-popup', handleOpen);
      window.removeEventListener('open-feedback-form', () => {});
    };
  }, []);

  // Timer to open popup after engagement delay on eligible routes
  useEffect(() => {
    if (testimonials.length === 0 || isRouteExcluded(pathname) || isDismissed()) {
      return;
    }

    const timer = setTimeout(() => {
      // Re-verify route in case navigation occurred during timeout
      if (
        !isRouteExcluded(window.location.pathname) &&
        !isDismissed() &&
        // Only one popup opens by itself per visit (see popupBudget).
        claimAutoPopup('reviews')
      ) {
        setIsOpen(true);
      }
    }, ENGAGEMENT_DELAY_MS);

    return () => clearTimeout(timer);
  }, [pathname, testimonials.length]);

  // Carousel auto-advance
  useEffect(() => {
    if (!isOpen || view !== 'testimonials' || isPaused || prefersReducedMotion || testimonials.length < 2) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [isOpen, view, isPaused, testimonials.length, prefersReducedMotion]);

  // Keyboard navigation & focus management
  useEffect(() => {
    if (!isOpen) return;

    // Focus close button on open for accessibility
    setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      } else if (view === 'testimonials') {
        if (e.key === 'ArrowRight') {
          handleNext();
        } else if (e.key === 'ArrowLeft') {
          handlePrev();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, view, testimonials.length]);

  const handleDismiss = useCallback(() => {
    setDismissed(COOLDOWN_DAYS);
    setIsOpen(false);
    setView('testimonials');
  }, []);

  const handlePrev = useCallback(() => {
    if (testimonials.length < 2) return;
    setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  }, [testimonials.length]);

  const handleNext = useCallback(() => {
    if (testimonials.length < 2) return;
    setCurrentIndex((prev) => (prev + 1) % testimonials.length);
  }, [testimonials.length]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (message.trim().length < 15) {
      setSubmitError('Please write at least 15 characters of feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          rating,
          category,
          message: message.trim(),
          display_name: displayName.trim() || undefined,
          consent_to_publish: consent,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const errorMsg =
          data.errors && typeof data.errors === 'object'
            ? Object.values(data.errors).join(' ')
            : data.message || 'Failed to submit feedback.';
        setSubmitError(errorMsg);
      } else {
        setSubmitSuccess(true);
        // Persist dismissal so user is not prompted again immediately
        setDismissed(14);
        setTimeout(() => {
          setMessage('');
          setSubmitSuccess(false);
          setIsOpen(false);
          setView('testimonials');
        }, 3000);
      }
    } catch {
      setSubmitError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // If closed or on an active exam / auth path, do not render
  if (!isOpen || isRouteExcluded(pathname)) return null;

  const currentItem = testimonials[currentIndex] ?? testimonials[0];
  // With no published reviews there is nothing to show, so open on the form.
  const activeView = view === 'testimonials' && !currentItem ? 'form' : view;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="testimonial-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
      onKeyDown={(e) => {
        if (e.key === 'Escape') handleDismiss();
      }}
    >
      <div
        ref={modalRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden transform transition-all duration-300"
      >
        {/* Header gradient banner */}
        <div className="bg-gradient-to-r from-[#594fb6] to-[#43399e] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 id="testimonial-popup-title" className="text-lg font-bold leading-tight">
                {activeView === 'testimonials' ? 'What students say' : 'Share your story'}
              </h2>
              <p className="text-xs text-white/80">Ofijan Exams — Your Exam Companion</p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            onClick={handleDismiss}
            aria-label="Close popup"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors focus:outline-none focus:ring-2 focus:ring-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View 1: Testimonials Carousel */}
        {activeView === 'testimonials' && currentItem && (
          <div className="p-6">
            {/* Testimonial Quote Card */}
            <div className="min-h-[140px] flex flex-col justify-between py-2">
              <p className="text-gray-800 text-sm sm:text-base leading-relaxed italic mb-4">
                &ldquo;{currentItem.testimony}&rdquo;
              </p>
              <div className="flex items-center justify-between mt-auto">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#594fb6]/10 border border-[#594fb6]/20 flex items-center justify-center font-bold text-[#594fb6] text-sm">
                    {currentItem.studentName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 leading-tight">
                      {currentItem.studentName}
                    </h4>
                    <p className="text-xs text-gray-500 font-medium">
                      {currentItem.exam === 'GAT' ? 'Preparing for the GAT' : 'Preparing for the Exit Exam'}
                    </p>
                  </div>
                </div>

                {currentItem.rating !== null && (
                  <div className="flex text-amber-400" aria-label={`Rated ${currentItem.rating} of 5`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 ${
                          i < (currentItem.rating ?? 0)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Carousel Navigation & Indicators */}
            {testimonials.length > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
              <div className="flex gap-1.5 items-center">
                {testimonials.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all duration-200 ${
                      idx === currentIndex ? 'w-6 bg-[#594fb6]' : 'w-2 bg-gray-200 hover:bg-gray-300'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrev}
                  aria-label="Previous testimonial"
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNext}
                  aria-label="Next testimonial"
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() => setView('form')}
                className="flex-1 py-2.5 px-4 bg-[#594fb6] hover:bg-[#4a409d] text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                Share your story
              </button>
              <button
                onClick={handleDismiss}
                className="py-2.5 px-4 text-gray-600 hover:text-gray-800 text-sm font-medium rounded-xl hover:bg-gray-100 transition"
              >
                Maybe later
              </button>
            </div>
          </div>
        )}

        {/* View 2: Feedback Form */}
        {activeView === 'form' && (
          <div className="p-6">
            {submitSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Thank you for your review</h3>
                <p className="text-sm text-gray-600 max-w-sm mx-auto">
                  We received it. It will appear on Ofijan after our team checks it.
                </p>
              </div>
            ) : !isLoggedIn ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-gray-900">Log in to share your story</h3>
                <p className="text-sm text-gray-600 max-w-sm mx-auto">
                  Reviews come from student accounts, so other students know they are real.
                </p>
                <a
                  href={`/login?redirect=${encodeURIComponent(pathname || '/')}`}
                  className="inline-flex items-center justify-center py-2.5 px-5 bg-[#594fb6] hover:bg-[#4a409d] text-white text-sm font-semibold rounded-xl transition"
                >
                  Log in
                </a>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                {submitError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Rating selection */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    How would you rate Ofijan? *
                  </label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-gray-300 hover:scale-110 transition"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-7 h-7 ${
                            star <= (hoverRating || rating)
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Exam Category */}
                <div>
                  <label
                    htmlFor="feedback-category-select"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Which exam are you preparing for? *
                  </label>
                  <select
                    id="feedback-category-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                  >
                    {SUPPORTED_EXAM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Written Message */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label
                      htmlFor="feedback-message-text"
                      className="text-xs font-semibold text-gray-700"
                    >
                      Your Story or Feedback *
                    </label>
                    <span className="text-[11px] text-gray-400">
                      {message.length} / 500
                    </span>
                  </div>
                  <textarea
                    id="feedback-message-text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={500}
                    rows={4}
                    placeholder="How did Ofijan help you prepare? What features worked best for you?"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                    required
                  />
                </div>

                {/* Optional Display Name */}
                <div>
                  <label
                    htmlFor="feedback-display-name"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Display Name (Optional)
                  </label>
                  <input
                    id="feedback-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your first name"
                    maxLength={50}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Leave blank to appear as an anonymous student.
                  </p>
                </div>

                {/* Consent Checkbox */}
                <div className="flex items-start gap-2 pt-1">
                  <input
                    id="feedback-consent-checkbox"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded text-[#594fb6] focus:ring-[#594fb6]"
                  />
                  <label htmlFor="feedback-consent-checkbox" className="text-xs text-gray-600 leading-tight">
                    I agree to let Ofijan publish my review and display name publicly after review.
                  </label>
                </div>

                {/* Form Buttons */}
                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => (testimonials.length > 0 ? setView('testimonials') : handleDismiss())}
                    className="px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !consent || message.trim().length < 15}
                    className="flex-1 py-2.5 bg-[#594fb6] hover:bg-[#4a409d] text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submitting ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Submit Feedback'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
