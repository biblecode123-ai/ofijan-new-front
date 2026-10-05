import { fetchAPI } from './apiClient';
import { API_BASE_URL } from './config';
import { optionText, resolveCorrectIndex, extractQuestionsArray, type RawQuestionShape } from './answerKey';

/**
 * Answer keys for an exam, resolved from the dedicated /exams/question/by-exam/{id}
 * endpoint (which carries complete question options and is_correct flags), with a fallback
 * to the unversioned /exams/{id}/questions endpoint, then the PUBLIC `?mode=study` mirror.
 *
 * Returns question id → 0-based option index. An unreachable mirror yields an
 * empty map: callers keep keys unknown rather than inventing one.
 */
export const fetchMirrorAnswerKeys = async (
  examId: string | number
): Promise<Map<number, number>> => {
  const keysById = new Map<number, number>();

  const extractKeys = (list: unknown[]): boolean => {
    let found = false;
    for (const item of list) {
      const wrapper = (item ?? {}) as RawQuestionShape;
      const q = wrapper.question ?? wrapper;
      const options = (Array.isArray(q.options) ? q.options : []).map(optionText);
      const idx = resolveCorrectIndex(q, wrapper, options);
      const id = Number(q.id ?? wrapper.id);
      if (idx >= 0 && Number.isFinite(id)) { keysById.set(id, idx); found = true; }
    }
    return found;
  };

  // Priority 1: Full question details endpoint /exams/question/by-exam/{id}
  // Returns all questions with is_correct flags — not rate-limited.
  try {
    const byExam = await fetchAPI<any>(
      `/exams/question/by-exam/${examId}`,
      {},
      API_BASE_URL
    );
    const list = Array.isArray(byExam) ? byExam : (byExam?.data || byExam?.questions || []);
    if (Array.isArray(list) && list.length > 0 && extractKeys(list)) return keysById;
  } catch {
    // Fall through.
  }

  // Priority 2: Unversioned /api/exams/{id}/questions — not rate-limited, has is_correct flags.
  try {
    const res = await fetchAPI<any>(`/exams/${examId}/questions`, {}, API_BASE_URL);
    const list = extractQuestionsArray(res);
    if (list.length > 0 && extractKeys(list)) return keysById;
  } catch {
    // Fall through.
  }

  // Priority 3: Public study mirror (may be rate-limited, but worth trying as last resort).
  try {
    const mirror = await fetchAPI<{ data?: { questions?: unknown[] }; questions?: unknown[] }>(
      `/exams/public/${examId}/questions?mode=study`,
      {},
      API_BASE_URL
    );
    const items: unknown[] = mirror?.data?.questions || mirror?.questions || [];
    if (Array.isArray(items)) extractKeys(items);
  } catch {
    // Mirror unreachable — keys stay unknown; no answer is ever invented.
  }
  return keysById;
};
