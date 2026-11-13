"use client";

import { memo, useState } from 'react';
import { Flag, MessageSquare } from 'lucide-react';
import { useAuth } from '@shared/contexts/AuthContext';
import QuestionFeedbackModal from './QuestionFeedbackModal';

type FeedbackTriggerVariant = 'chip' | 'link';

interface QuestionFeedbackButtonProps {
  questionId: number;
  examAttemptId?: number;
  /**
   * 'chip' (default) is the bordered pill used on the study/test pages;
   * 'link' is the inline text link used in the exam runner's question panel.
   */
  variant?: FeedbackTriggerVariant;
  /** Overrides the default trigger text ("Report" for chip, "Give Feedback" for link). */
  label?: string;
  className?: string;
  /**
   * Handed to the modal so signed-out visitors get a login prompt. Without it
   * the trigger is hidden entirely for signed-out visitors.
   */
  onRequireLogin?: () => void;
}

const TRIGGER_CLASSES: Record<FeedbackTriggerVariant, string> = {
  chip: 'inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-primary/40 hover:text-primary',
  link: 'text-blue-700 hover:text-blue-900 font-medium text-sm flex items-center gap-1',
};

/**
 * The single entry point to question feedback. Both the exam runner and the
 * study page render this; the form itself lives in QuestionFeedbackModal so
 * the two surfaces cannot drift apart.
 */
function QuestionFeedbackButton({
  questionId,
  examAttemptId,
  variant = 'chip',
  label,
  className,
  onRequireLogin,
}: QuestionFeedbackButtonProps) {
  const { isLoggedIn } = useAuth();
  const [open, setOpen] = useState(false);

  if (!isLoggedIn && !onRequireLogin) return null;

  const triggerText = label ?? (variant === 'link' ? 'Give Feedback' : 'Report');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Report an issue with this question"
        className={`${TRIGGER_CLASSES[variant]}${className ? ` ${className}` : ''}`}
      >
        {variant === 'link' ? <MessageSquare className="h-4 w-4" /> : <Flag className="h-3.5 w-3.5" />}
        <span>{triggerText}</span>
      </button>

      {open && (
        <QuestionFeedbackModal
          questionId={questionId}
          examAttemptId={examAttemptId}
          onClose={() => setOpen(false)}
          onRequireLogin={
            onRequireLogin
              ? () => {
                  setOpen(false);
                  onRequireLogin();
                }
              : undefined
          }
        />
      )}
    </>
  );
}

// Memoized: one instance per question inside exam modes that re-render every
// timer tick — memo prevents the trigger from re-rendering each second.
export default memo(QuestionFeedbackButton);
