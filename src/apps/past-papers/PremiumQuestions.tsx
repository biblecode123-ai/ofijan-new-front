'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Crown } from 'lucide-react';
import QuestionSequence, { type SequenceQuestion } from './QuestionSequence';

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
  const [unlocked, setUnlocked] = useState<SequenceQuestion[] | null>(null);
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
          setUnlocked((data.questions as SequenceQuestion[]).filter((q) => numbers.includes(q.number) && q.images?.length));
        } else {
          setState('locked');
        }
      })
      .catch(() => setState('locked'));
  }, [slug, numbers]);

  if (unlocked) {
    return <QuestionSequence questions={unlocked} label="Premium past paper questions" />;
  }

  const next = `/past-papers/${slug}`;
  return (
    <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-50 p-5 ring-1 ring-amber-300">
      <p className="flex items-center gap-2 font-semibold text-amber-900">
        <Crown className="h-5 w-5 text-amber-600" />
        Continue with Ofijan Premium
      </p>
      <p className="mt-1 text-sm text-amber-900/80">
        Unlock the remaining image questions and all Premium past papers for {departmentName ?? 'your department'}.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {state === 'guest' ? (
          <>
            <Link href={`/register?redirect=${encodeURIComponent(next)}`} className="rounded-xl bg-amber-500 px-4 py-2.5 font-semibold text-white hover:bg-amber-600">
              Sign up free
            </Link>
            <Link href={`/login?redirect=${encodeURIComponent(next)}`} className="rounded-xl px-4 py-2.5 font-semibold text-amber-900 ring-1 ring-amber-300 hover:bg-white">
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
