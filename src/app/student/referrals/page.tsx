"use client";

import { useCallback, useEffect, useState } from "react";
import StudentLayout from "@shared/components/StudentLayout";
import { referralsAPI, type MyReferralStats } from "@shared/lib/apiClient";
import {
  ArrowRight,
  Check,
  Copy,
  Gift,
  RefreshCw,
  Share2,
  Users,
  Wallet,
} from "lucide-react";

function StudentReferralsContent() {
  const [stats, setStats] = useState<MyReferralStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await referralsAPI.getMyStats();
      if (!response.success || !response.data) {
        throw new Error("Could not load your referral details.");
      }
      setStats(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your referral details.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const copyReferralLink = async () => {
    if (!stats?.referral_link) return;
    try {
      await navigator.clipboard.writeText(stats.referral_link);
      setCopied(true);
      setStatusMessage("Your referral link has been copied.");
      window.setTimeout(() => {
        setCopied(false);
        setStatusMessage(null);
      }, 2200);
    } catch {
      setStatusMessage("Could not copy automatically. Select the link and copy it manually.");
    }
  };

  const shareReferralLink = async () => {
    if (!stats?.referral_link) return;
    const shareData = {
      title: "Study with me on Ofijan",
      text: "I'm using Ofijan to prepare for the Exit Exam and NGAT/GAT. Join me and practise with thousands of exam questions.",
      url: stats.referral_link,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await copyReferralLink();
      }
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setStatusMessage("Sharing was not completed. You can copy your link instead.");
      }
    }
  };

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <div className="h-8 w-56 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-muted" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-muted" />)}
        </div>
        <div className="mt-6 h-48 animate-pulse rounded-2xl bg-muted" />
      </main>
    );
  }

  if (error || !stats) {
    return (
      <main className="mx-auto flex min-h-[55vh] w-full max-w-3xl flex-col items-center justify-center px-4 py-12 text-center">
        <Gift className="h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold">Your referral details</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{error || "Your referral details are not available right now."}</p>
        <button onClick={() => void loadStats()} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">OFIJAN COMMUNITY</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Invite classmates. Study together.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Share Ofijan with students preparing for the Exit Exam and NGAT/GAT. Your referral activity and points are tracked here.
          </p>
        </div>
        <button onClick={() => void loadStats()} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium hover:bg-muted">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      <section className="mt-7 grid gap-4 sm:grid-cols-3" aria-label="Referral statistics">
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total referrals</span>
            <Users className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums">{stats.total_referrals.toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted-foreground">Students who registered with your code</p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Active referrals</span>
            <Gift className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums">{stats.active_referrals.toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted-foreground">Referred students marked active</p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Referral points earned</span>
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums">{stats.points_from_referrals.toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted-foreground">Points recorded from referral rewards</p>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="flex items-center gap-2">
          <Share2 className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold">Your personal referral link</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Send this link to classmates. If they register through it, Ofijan can connect their signup to your invitation.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            aria-label="Your referral link"
            readOnly
            value={stats.referral_link}
            className="min-w-0 flex-1 rounded-xl border bg-muted/40 px-4 py-3 text-sm text-foreground outline-none"
            onFocus={(event) => event.currentTarget.select()}
          />
          <button onClick={() => void copyReferralLink()} className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold hover:bg-muted">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy link"}
          </button>
          <button onClick={() => void shareReferralLink()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
            <Share2 className="h-4 w-4" /> Share link
          </button>
        </div>
        {statusMessage && <p role="status" aria-live="polite" className="mt-3 text-sm text-primary">{statusMessage}</p>}
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-md bg-muted px-2 py-1 font-semibold text-foreground">Your code</span>
          <span className="font-mono font-semibold text-foreground">{stats.referral_code}</span>
        </div>
      </section>

      <section className="mt-6 rounded-2xl bg-primary/5 p-5 sm:p-7">
        <h2 className="text-lg font-bold">How it works</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-background p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">1</span>
            <h3 className="mt-3 font-semibold">Share your link</h3>
            <p className="mt-1 text-sm text-muted-foreground">Send it to friends and classmates preparing for their exams.</p>
          </div>
          <div className="rounded-xl bg-background p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">2</span>
            <h3 className="mt-3 font-semibold">They register</h3>
            <p className="mt-1 text-sm text-muted-foreground">Your invitation is recorded when a new student signs up through your link.</p>
          </div>
          <div className="rounded-xl bg-background p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">3</span>
            <h3 className="mt-3 font-semibold">Track your rewards</h3>
            <p className="mt-1 text-sm text-muted-foreground">Qualifying referral activity and points appear in your account.</p>
          </div>
        </div>
        <a href="/student/leaderboard" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
          See the student leaderboard <ArrowRight className="h-4 w-4" />
        </a>
      </section>
    </main>
  );
}


/** Use the shared student shell so referrals has the same navigation as every student page. */
export default function StudentReferralsPage() {
  return (
    <StudentLayout>
      <StudentReferralsContent />
    </StudentLayout>
  );
}
