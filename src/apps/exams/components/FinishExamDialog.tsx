"use client";

import React, { useEffect, useId, useRef } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';

interface FinishExamDialogProps {
  open: boolean;
  /** Questions the student can answer in this attempt. */
  totalQuestions: number;
  unansweredCount: number;
  submitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
}

/**
 * "Finish exam?" confirmation: says how many questions are still unanswered
 * before the attempt is submitted. Accessible modal — role="dialog",
 * aria-modal, labelled + described, focus moves into it (Cancel), Tab is
 * trapped inside, Escape closes it and focus returns to the opener.
 */
const FinishExamDialog: React.FC<FinishExamDialogProps> = ({
  open,
  totalQuestions,
  unansweredCount,
  submitting = false,
  onConfirm,
  onCancel,
  confirmLabel = 'Submit exam',
}) => {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  const submittingRef = useRef(submitting);
  useEffect(() => {
    onCancelRef.current = onCancel;
    submittingRef.current = submitting;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!submittingRef.current) onCancelRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, [open]);

  if (!open) return null;

  const answered = Math.max(0, totalQuestions - unansweredCount);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" onClick={submitting ? undefined : onCancel} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          {unansweredCount > 0 ? (
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-500" aria-hidden="true" />
          ) : (
            <CheckCircle className="mt-0.5 h-6 w-6 shrink-0 text-green-600" aria-hidden="true" />
          )}
          <div>
            <h2 id={titleId} className="text-lg font-bold text-gray-900">
              Finish and submit your exam?
            </h2>
            <div id={descId} className="mt-2 space-y-1 text-sm text-gray-600">
              <p>
                You answered {answered} of {totalQuestions} question{totalQuestions === 1 ? '' : 's'}.
              </p>
              {unansweredCount > 0 ? (
                <p className="font-semibold text-amber-700">
                  {unansweredCount} question{unansweredCount === 1 ? ' is' : 's are'} still unanswered.
                </p>
              ) : (
                <p>Every question has an answer.</p>
              )}
              <p>You can&apos;t change your answers after submitting.</p>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg border border-gray-300 px-5 py-2.5 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Keep working
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="rounded-lg bg-green-600 px-5 py-2.5 font-bold text-white transition hover:bg-green-700 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinishExamDialog;
