import { useState, useRef, useCallback } from 'react';
import { aiAPI } from '../lib/apiClient';

export type ExplanationLevel = 'brief' | 'detailed' | 'comprehensive';

interface FetchExplanationParams {
  questionId: string;
  questionText: string;
  correctAnswer: string;
  studentAnswer: string;
  options?: string[];
  level?: ExplanationLevel;
  promptTemplate?: string;
}

interface UseAIExplanationReturn {
  /** Map of questionId → explanation markdown string (cached) */
  explanations: Record<string, string>;
  /** Map of questionId → loading boolean */
  loadingIds: Record<string, boolean>;
  /** Map of questionId → error message */
  errors: Record<string, string>;
  /**
   * Fetch an AI explanation for a question.
   * No-ops if already cached or a request is in-flight, unless { force: true }
   * is passed — used when the student changes their answer and the cached
   * explanation no longer matches the new choice.
   */
  fetchExplanation: (params: FetchExplanationParams, options?: { force?: boolean }) => Promise<void>;
  /** Clear error for a specific question (e.g. to allow retry) */
  clearError: (questionId: string) => void;
}

export function useAIExplanation(): UseAIExplanationReturn {
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Track in-flight requests to prevent duplicate calls
  const inFlight = useRef<Set<string>>(new Set());

  const fetchExplanation = useCallback(
    async (
      {
        questionId,
        questionText,
        correctAnswer,
        studentAnswer,
        options,
        level = 'detailed',
        promptTemplate,
      }: FetchExplanationParams,
      fetchOptions?: { force?: boolean }
    ): Promise<void> => {
      // Cache hit — already have this explanation (unless a force-refresh
      // was requested, e.g. the student changed their answer)
      if (explanations[questionId] && !fetchOptions?.force) return;
      // Already fetching this question
      if (inFlight.current.has(questionId)) return;

      inFlight.current.add(questionId);
      setLoadingIds((prev) => ({ ...prev, [questionId]: true }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });

      try {
        const res = await aiAPI.explainQuestion({
          question_id: Number(questionId),
          student_answer: studentAnswer,
          ...(promptTemplate ? { prompt_template: promptTemplate } : {}),
        });

        if (res.success && res.ai_explanation) {
          setExplanations((prev) => ({
            ...prev,
            [questionId]: res.ai_explanation!,
          }));
        } else {
          setErrors((prev) => ({
            ...prev,
            [questionId]: res.message || 'Could not generate explanation. Please try again.',
          }));
        }
      } catch (err: any) {
        setErrors((prev) => ({
          ...prev,
          [questionId]: err?.message || 'Network error. Please check your connection.',
        }));
      } finally {
        inFlight.current.delete(questionId);
        setLoadingIds((prev) => {
          const next = { ...prev };
          delete next[questionId];
          return next;
        });
      }
    },
    [explanations]
  );

  const clearError = useCallback((questionId: string) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  }, []);

  return { explanations, loadingIds, errors, fetchExplanation, clearError };
}
