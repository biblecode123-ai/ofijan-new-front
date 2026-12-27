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

export function trackPageView(pagePath: string): void {
  if (typeof window === 'undefined') return;

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: pagePath,
    });
  } else if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: 'page_view',
      page_path: pagePath,
    });
  }
}

export function trackEvent(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params || {});
  } else if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: eventName,
      ...params,
    });
  }
}

/**
 * Track user starting an exam attempt
 */
export function trackExamStart(examId: string | number, title?: string, mode?: string): void {
  trackEvent('exam_start', {
    exam_id: String(examId),
    exam_title: title || `Exam #${examId}`,
    exam_mode: mode || 'practice',
  });
}

/**
 * Track user completing an exam attempt
 */
export function trackExamComplete(
  examId: string | number,
  score?: number,
  totalQuestions?: number,
  passed?: boolean
): void {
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
