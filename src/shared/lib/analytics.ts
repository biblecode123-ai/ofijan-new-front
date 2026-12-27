/**
 * Google Analytics (GA4) Custom Event & Page View Tracking Utility
 * Safely guards against server-side rendering and missing gtag.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** Queue a real gtag command even when the external script is still loading.
 * A GTM-style { event: ... } object is not a gtag.js command and was silently
 * ignored by this site's direct GA4 installation.
 */
function sendGtagEvent(eventName: string, params: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  const hostname = window.location.hostname.toLowerCase();
  if (hostname !== 'ofijan.com' && hostname !== 'www.ofijan.com') return;

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
    return;
  }

  // gtag.js consumes queued command arguments from dataLayer once it loads.
  // Keep the command tuple so the first page view/event is not lost to a race.
  const dataLayer = window.dataLayer ?? (window.dataLayer = []);
  const queueCommand = function (..._args: unknown[]) {
    dataLayer.push(arguments as unknown as unknown[]);
  };
  queueCommand('event', eventName, params);
}

export function trackPageView(pagePath: string): void {
  sendGtagEvent('page_view', { page_path: pagePath });
}

export function trackEvent(eventName: string, params?: Record<string, unknown>): void {
  sendGtagEvent(eventName, params || {});
}

/** Prevent repeated events when a student reloads or resumes one attempt. */
function wasExamAttemptEventTracked(eventName: string, attemptId?: string | number): boolean {
  if (typeof window === 'undefined' || attemptId == null || String(attemptId).trim() === '') return false;
  const key = `ofijan_ga4_${eventName}_${String(attemptId)}`;
  try {
    if (window.localStorage.getItem(key)) return true;
    window.localStorage.setItem(key, '1');
  } catch {
    // Analytics deduplication is optional; it must never interrupt an exam.
  }
  return false;
}

/**
 * Track user starting an exam attempt. attemptId is used only for local
 * deduplication and is never sent to Google Analytics.
 */
export function trackExamStart(
  examId: string | number,
  title?: string,
  mode?: string,
  attemptId?: string | number,
): void {
  if (wasExamAttemptEventTracked('exam_start', attemptId)) return;
  trackEvent('exam_start', {
    exam_id: String(examId),
    exam_title: title || `Exam #${examId}`,
    exam_mode: mode || 'practice',
  });
}

/**
 * Track user completing an exam attempt. attemptId is used only for local
 * deduplication and is never sent to Google Analytics.
 */
export function trackExamComplete(
  examId: string | number,
  score?: number,
  totalQuestions?: number,
  passed?: boolean,
  attemptId?: string | number,
): void {
  if (wasExamAttemptEventTracked('exam_complete', attemptId)) return;
  trackEvent('exam_complete', {
    exam_id: String(examId),
    score: score != null ? Number(score) : undefined,
    total_questions: totalQuestions != null ? Number(totalQuestions) : undefined,
    passed: passed != null ? Boolean(passed) : undefined,
  });
}

/**
 * Track user signup
 */
export function trackSignUp(method: string = 'email'): void {
  trackEvent('sign_up', {
    method,
  });
}

/**
 * Track user login
 */
export function trackLogin(method: string = 'email'): void {
  trackEvent('login', {
    method,
  });
}

/**
 * Track search queries
 */
export function trackSearch(searchTerm: string): void {
  if (!searchTerm.trim()) return;
  trackEvent('search', {
    search_term: searchTerm.trim(),
  });
}

/**
 * Track premium upgrade click
 */
export function trackPremiumIntent(plan?: string, source?: string): void {
  trackEvent('view_promotion', {
    promotion_id: plan || 'premium_plan',
    promotion_name: 'Premium Subscription Upgrade',
    source: source || 'unknown',
  });
}


/**
 * Track a purchase only after the backend confirms payment success.
 * transactionId is a payment reference, never student-identifying data.
 */
export function trackPurchase(transactionId: string, value: number, itemName?: string): void {
  const amount = Number(value);
  if (!transactionId.trim() || !Number.isFinite(amount) || amount <= 0) return;

  trackEvent('purchase', {
    transaction_id: transactionId,
    value: amount,
    currency: 'ETB',
    ...(itemName ? { items: [{ item_name: itemName, price: amount, quantity: 1 }] } : {}),
  });
}
