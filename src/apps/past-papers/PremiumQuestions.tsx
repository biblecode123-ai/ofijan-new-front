'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Crown, Lock } from 'lucide-react';

type LockedQuestion = {
  number: number;
  locked: boolean;
  images: { url: string; width: number | null; height: number | null }[];
};

/**
 * Premium part of a past paper. Rendered on the server as a grid of locked
 * question numbers (what crawlers see). In the browser, a signed-in student is
 * re-checked against the API; Premium students of the department get the
 * images through short-lived signed URLs, loaded lazily one by one.
 */
export default function PremiumQuestions({
  slug,
  departmentId,
  departmentName,
  numbers,
}: {
  slug: string;
  departmentId: number;
  departmentName: string | null;
  numbers: number[];
}) {
  const [unlocked, setUnlocked] = useState<LockedQuestion[] | null>(null);
  const [state, setState] = useState<'idle' | 'checking' | 'guest' | 'locked'>('idle');

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setState('guest');
      return;
    }
    setState('checking');
    fetch(`/api/v1/past-papers/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const data = json?.data;
        if (data?.access?.premium) {
          setUnlocked((data.questions as LockedQuestion[]).filter((q) => q.number > 0 && !q.locked && q.images.length && numbers.includes(q.number)));
        } else {
          setState('locked');
        }
      })
      .catch(() => setState('locked'));
  }, [slug, numbers]);

  if (unlocked) {
    return (
      <ol className="space-y-4">
        {unlocked.map((q) => (
          <li key={q.number} id={`q${q.number}`} className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-amber-200">
            <h3 className="mb-2 text-sm font-semibold text-gray-500">Question {q.number}</h3>
            {q.images.map((img) => (
              // Signed, short-lived URLs: plain <img> so the optimizer never caches Premium bytes.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={img.url}
                src={img.url}
                alt={`Question ${q.number}`}
                width={img.width ?? 900}
                height={img.height ?? 240}
                loading="lazy"
                decoding="async"
                className="h-auto w-full rounded-lg"
              />
            ))}
          </li>
        ))}
      </ol>
    );
  }

  const next = `/past-papers/${slug}`;
  return (
    <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-50 p-5 ring-1 ring-amber-300">
      <p className="flex items-center gap-2 font-semibold text-amber-800">
        <Crown className="h-5 w-5 text-amber-500" />
        {numbers.length} more questions with Ofijan Premium
      </p>
      <p className="mt-1 text-sm text-amber-900/80">
        One payment unlocks every Premium past paper and exam for {departmentName ?? 'your department'}.
      </p>
      <ul className="mt-4 grid grid-cols-8 gap-1.5 sm:grid-cols-10" aria-label="Locked questions">
        {numbers.map((n) => (
          <li key={n} className="flex items-center justify-center gap-0.5 rounded-md bg-white/70 py-1.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
            <Lock className="h-3 w-3" aria-hidden />
            {n}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-3">
        {state === 'guest' ? (
          <>
            <Link href={`/register?redirect=${encodeURIComponent(next)}`} className="rounded-xl bg-amber-500 px-4 py-2.5 font-semibold text-white hover:bg-amber-600">
              Sign up free
            </Link>
            <Link href={`/login?redirect=${encodeURIComponent(next)}`} className="rounded-xl px-4 py-2.5 font-semibold text-amber-800 ring-1 ring-amber-300 hover:bg-white">
              Log in
            </Link>
          </>
        ) : (
          <Link
            href={`/pricing?department_id=${departmentId}`}
            className="rounded-xl bg-amber-500 px-4 py-2.5 font-semibold text-white hover:bg-amber-600"
            aria-disabled={state === 'checking'}
          >
            {state === 'checking' ? 'Checking your access…' : 'Unlock with Premium'}
          </Link>
        )}
      </div>
    </div>
  );
}
