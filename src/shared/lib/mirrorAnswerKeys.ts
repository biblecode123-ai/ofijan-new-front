import { fetchAPI } from './apiClient';
import { API_BASE_URL } from './config';
import { optionText, resolveCorrectIndex, type RawQuestionShape } from './answerKey';

/**
 * Answer keys for an exam, resolved from the PUBLIC `?mode=study` mirror —
 * the same source the guest flow relies on. The authenticated questions
 * payload strips `is_correct`/`answer` entirely, so this is how signed-in
 * students get locally displayable correct answers.
 *
 * Returns question id → 0-based option index. An unreachable mirror yields an
 * empty map: callers keep keys unknown rather than inventing one.
 */
export const fetchMirrorAnswerKeys = async (
  examId: string | number
): Promise<Map<number, number>> => {
  const keysById = new Map<number, number>();
  try {
    const mirror = await fetchAPI<{ data?: { questions?: unknown[] }; questions?: unknown[] }>(
      `/exams/public/${examId}/questions?mode=study`,
      {},
      API_BASE_URL
    );
    const items: unknown[] = mirror?.data?.questions || mirror?.questions || [];
    if (!Array.isArray(items)) return keysById;

    for (const item of items) {
      const wrapper = (item ?? {}) as RawQuestionShape;
      const q = wrapper.question ?? wrapper;
      const options = (Array.isArray(q.options) ? q.options : []).map(optionText);
      const idx = resolveCorrectIndex(q, wrapper, options);
      const id = Number(q.id ?? wrapper.id);
      if (idx >= 0 && Number.isFinite(id)) keysById.set(id, idx);
    }
  } catch {
    // Mirror unreachable — keys stay unknown; no answer is ever invented.
  }
  return keysById;
};
