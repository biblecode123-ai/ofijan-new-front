'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type SequenceQuestion = {
  number: number;
  images: { url: string; width: number | null; height: number | null }[];
};

export default function QuestionSequence({
  questions,
  label = 'Past paper questions',
}: {
  questions: SequenceQuestion[];
  label?: string;
}) {
  const [active, setActive] = useState(0);
  const question = questions[active];
  const image = question?.images?.[0];

  if (!questions.length) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">{label}</p>
          <p className="text-xs text-gray-500">Question {active + 1} of {questions.length}</p>
        </div>
        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-gray-100 sm:w-32" aria-label={`Progress: ${active + 1} of ${questions.length}`}>
          <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${((active + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex min-h-[260px] items-center justify-center bg-gray-50 p-3 sm:min-h-[420px] sm:p-5">
        {image ? (
          <div
            className="block w-full select-none"
            onContextMenu={(event) => event.preventDefault()}
            onDragStart={(event) => event.preventDefault()}
            aria-label="Protected past-paper question image"
          >
            {/* Use a plain img for signed Premium URLs; preserve the screenshot without cropping. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.url}
              alt={`Question ${question?.number ?? active + 1}`}
              width={image.width ?? 1200}
              height={image.height ?? 900}
              loading={active === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
              onContextMenu={(event) => event.preventDefault()}
              onDragStart={(event) => event.preventDefault()}
              className="pointer-events-none mx-auto h-auto max-h-[72vh] w-auto max-w-full rounded-lg object-contain"
              style={{ userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
            />
          </div>
        ) : (
          <p className="text-sm text-gray-500">Question image is not available.</p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-gray-100 p-3">
        <button
          type="button"
          onClick={() => setActive((n) => Math.max(0, n - 1))}
          disabled={active === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        <span className="text-xs font-medium text-gray-500">{active + 1} / {questions.length}</span>
        <button
          type="button"
          onClick={() => setActive((n) => Math.min(questions.length - 1, n + 1))}
          disabled={active === questions.length - 1}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
