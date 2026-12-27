/**
 * The free preview of a Premium exam.
 *
 * The API normally caps the questions itself and says so in `limit_info`, but
 * one of the routes the app falls back to returns every question without it.
 * The cap is therefore applied here too: a Premium exam is never opened past
 * its free questions for someone without Premium, whatever the API sent.
 * This only limits what is shown. The API must still withhold the rest.
 */

/** Free questions in a Premium exam when the API gives no limit of its own. */
export const PREMIUM_PREVIEW_QUESTIONS = 10;

export interface LimitInfo {
  question_limit?: number;
  total_questions?: number;
  showing_questions?: number;
  has_limit?: boolean;
  /** Lock reason from the backend: 'guest' (free budget) or 'premium'. */
  lock?: "guest" | "premium" | null;
  requires_auth?: boolean;
  requires_upgrade?: boolean;
  /** Authoritative backend wording for the lock. */
  message?: string;
}

export function applyPremiumPreview<T>({
  questions,
  limitInfo,
  isPremiumExam,
  hasPremium,
  examQuestionCount,
}: {
  questions: T[];
  limitInfo: LimitInfo | null;
  isPremiumExam: boolean;
  hasPremium: boolean;
  /** Total from the exam record, for payloads that hold only the preview. */
  examQuestionCount?: number | null;
}): { questions: T[]; limitInfo: LimitInfo | null } {
  if (!isPremiumExam || hasPremium) return { questions, limitInfo };

  const apiLimit = limitInfo?.has_limit ? Number(limitInfo.question_limit) : 0;
  const cap = apiLimit > 0 ? apiLimit : PREMIUM_PREVIEW_QUESTIONS;
  const shown = questions.length > cap ? questions.slice(0, cap) : questions;
  const total = Math.max(questions.length, Number(limitInfo?.total_questions) || 0, Number(examQuestionCount) || 0);
  if (total <= shown.length) return { questions: shown, limitInfo };

  return {
    questions: shown,
    limitInfo: {
      ...limitInfo,
      has_limit: true,
      // Signing in alone does not open a Premium exam, so never say it does.
      lock: "premium",
      question_limit: shown.length,
      showing_questions: shown.length,
      total_questions: total,
    },
  };
}
