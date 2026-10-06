"use client";

import { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import { paymentApi } from '@shared/lib/apiClient';

interface PremiumStatusCardProps {
  pendingPayment: any;
  onUpgrade: () => void;
  refreshKey: number;
}

function formatDate(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function PremiumStatusCard({ pendingPayment, onUpgrade, refreshKey }: PremiumStatusCardProps) {
  const [subscription, setSubscription] = useState<any>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [isTutorial, setIsTutorial] = useState(false);
  const [premiumExpiresAt, setPremiumExpiresAt] = useState<string | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [subscriptionError, setSubscriptionError] = useState(false);
  const [subscriptionRetryKey, setSubscriptionRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetchSubscription = async () => {
      setSubscriptionLoading(true);
      setSubscriptionError(false);
      try {
        const res = await paymentApi.getMySubscription();
        if (!cancelled) {
          const sub = res?.subscription ?? null;
          setSubscription(sub && typeof sub === 'object' && Object.keys(sub).length > 0 ? sub : null);
          setIsPremium(Boolean(res?.is_premium));
          setIsTutorial(Boolean((res as any)?.is_tutorial || sub?.plan?.name?.toLowerCase().includes('tutorial')));
          setPremiumExpiresAt(res?.premium_expires_at ?? null);
        }
      } catch {
        if (!cancelled) setSubscriptionError(true);
      } finally {
        if (!cancelled) setSubscriptionLoading(false);
      }
    };
    fetchSubscription();
    return () => { cancelled = true; };
  }, [subscriptionRetryKey, refreshKey]);

  const subscriptionStatus = (() => {
    if (subscriptionLoading) return 'loading';
    if (subscriptionError) return 'error';
    // Backend is_premium is authoritative — covers legacy users with no
    // subscriptions row (the old "Free Plan" false-negative bug).
    if (isPremium) return 'active';

    if (!subscription) return 'none';

    const rawStatus = String(subscription.status || '').toLowerCase();
    const isActiveStatus = rawStatus === 'active' || rawStatus === 'approved';

    if (isActiveStatus) {
      const endDate = subscription.end_date ?? subscription.expires_at ?? subscription.expiry_date;
      if (endDate) {
        const endMs = new Date(endDate).getTime();
        if (!Number.isNaN(endMs) && endMs <= Date.now()) return 'expired';
      }
      const startDate = subscription.start_date ?? subscription.created_at;
      const durationDays = subscription.plan?.duration_days ?? subscription.duration_days;
      if (startDate && durationDays) {
        const startMs = new Date(startDate).getTime();
        if (!Number.isNaN(startMs)) {
          const endMs = startMs + Number(durationDays) * 24 * 60 * 60 * 1000;
          if (endMs <= Date.now()) return 'expired';
        }
      }
      return 'active';
    }
    if (rawStatus === 'expired' || rawStatus === 'inactive' || rawStatus === 'cancelled') return 'expired';
    return 'none';
  })();

  const planName = subscription?.plan?.name ?? subscription?.plan_name ?? subscription?.planName ?? (isTutorial ? 'Tutorial' : 'Premium');
  const expiryLabel = formatDate(
    premiumExpiresAt ?? subscription?.end_date ?? subscription?.expires_at ?? subscription?.expiry_date,
  );

  return (
    <div className={`rounded-xl p-6 border relative overflow-hidden group ${isTutorial ? 'bg-linear-to-br from-purple-500/10 to-indigo-500/10 border-purple-500/20' : 'bg-linear-to-br from-primary/10 to-indigo-500/10 border-primary/20'}`}>
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition duration-500">
        <ShieldCheck className={`w-20 h-20 ${isTutorial ? 'text-purple-600' : 'text-primary'}`} />
      </div>
      <h3 className="font-bold text-black mb-2 relative z-10 flex items-center gap-2">
        {isTutorial ? 'Tutorial Status' : 'Premium Status'}
        {subscriptionStatus === 'loading' ? (
          <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] font-bold rounded uppercase animate-pulse">Checking…</span>
        ) : subscriptionStatus === 'error' ? (
          <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-[10px] font-bold rounded uppercase">Unavailable</span>
        ) : subscriptionStatus === 'active' ? (
          <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase ${isTutorial ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}`}>Active · {planName}</span>
        ) : subscriptionStatus === 'expired' ? (
          <span className="px-2 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded uppercase">Expired</span>
        ) : (
          <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-[10px] font-bold rounded uppercase">Free Plan</span>
        )}
      </h3>
      <p className="text-sm text-gray-600 mb-1 relative z-10">
        {subscriptionStatus === 'loading'
          ? "Checking your subscription status…"
          : subscriptionStatus === 'error'
            ? "We couldn't verify your subscription right now. Try again in a moment."
            : subscriptionStatus === 'active'
              ? (isTutorial 
                  ? `You're on the ${planName} plan — exclusive tutorial content, unlimited exams, and AI insights are unlocked.`
                  : `You're on the ${planName} plan — unlimited exams, all gaming modes, and AI-powered performance insights are unlocked.`)
              : subscriptionStatus === 'expired'
                ? (isTutorial
                  ? "Your tutorial access has ended. Renew to restore tutorial exclusives, unlimited exams, and AI-powered performance insights."
                  : "Your premium access has ended. Renew to restore unlimited exams, gaming modes, and AI-powered performance insights.")
                : "You're on the Free Plan. Practice exams, track your progress, and build study plans — upgrade for unlimited exams, all gaming modes, and AI-powered performance insights."}
      </p>
      {subscriptionStatus === 'active' && expiryLabel && (
        <p className="text-xs text-gray-500 mb-4 relative z-10">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Active until {expiryLabel}
          </span>
        </p>
      )}
      {subscriptionStatus !== 'active' && subscriptionStatus !== 'loading' && (
        <p className="text-xs text-gray-500 mb-4 relative z-10">
          {subscriptionStatus === 'expired'
            ? 'Renew anytime to pick up where you left off.'
            : 'No credit card needed to start — upgrade when you are ready.'}
        </p>
      )}
      {subscriptionStatus === 'active' ? (
        <a
          href="/student/premium/status"
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold transition shadow-lg shadow-green-600/20 relative z-10"
        >
          <CheckCircle className="w-4 h-4" />
          View Subscription
        </a>
      ) : subscriptionStatus === 'error' ? (
        <button
          onClick={() => setSubscriptionRetryKey((k) => k + 1)}
          className="w-full py-2.5 bg-gray-500 hover:bg-gray-600 text-white rounded-lg text-sm font-bold transition relative z-10"
        >
          Retry
        </button>
      ) : subscriptionStatus === 'loading' ? (
        <button
          disabled
          className="w-full py-2.5 bg-gray-200 text-gray-400 rounded-lg text-sm font-bold relative z-10"
        >
          Checking…
        </button>
      ) : pendingPayment ? (
        <Link
          href="/student/premium"
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-bold transition shadow-lg shadow-amber-500/20 relative z-10"
        >
          <Clock className="w-4 h-4" />
          View Payment Status
        </Link>
      ) : (
        <button
          onClick={onUpgrade}
          className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-bold transition shadow-lg shadow-primary/20 relative z-10"
        >
          {subscriptionStatus === 'expired' ? 'Renew Premium' : 'Upgrade to Premium'}
        </button>
      )}
    </div>
  );
}
