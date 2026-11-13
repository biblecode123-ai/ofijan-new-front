import { fetchAPI } from './apiClient';
import { API_BASE_URL } from './config';
import { optionText, resolveCorrectIndex, extractQuestionsArray, type RawQuestionShape } from './answerKey';

export interface MirrorQuestionData {
  correctIndex: number;
  explanation?: string;
  correctAnswerText?: string;
}

/**
 * Answer keys and explanations for an exam, resolved from the dedicated /exams/question/by-exam/{id}
 * endpoint (which carries complete question options, is_correct flags, and explanations),
 * with fallback to unversioned /exams/{id}/questions and the public study mirror.
 */
export const fetchMirrorQuestionData = async (
  examId: string | number
): Promise<Map<number, MirrorQuestionData>> => {
  const dataById = new Map<number, MirrorQuestionData>();

  const extractData = (list: unknown[]): boolean => {
    let found = false;
    for (const item of list) {
      const wrapper = (item ?? {}) as RawQuestionShape;
      const q = wrapper.question ?? wrapper;
      const options = (Array.isArray(q.options) ? q.options : []).map(optionText);
      const idx = resolveCorrectIndex(q, wrapper, options);
      const id = Number(q.id ?? wrapper.id);
      const rawExpl = (q as any).explanation ?? (wrapper as any).explanation;
      const explanation =
        typeof rawExpl === 'string' && rawExpl.trim() !== ''
          ? rawExpl.trim()
          : undefined;

      if (Number.isFinite(id) && (idx >= 0 || explanation)) {
        dataById.set(id, {
          correctIndex: idx,
          explanation,
          correctAnswerText: idx >= 0 ? options[idx] : undefined,
        });
        found = true;
      }
    }
    return found;
  };

  // Priority 1: Full question details endpoint /exams/question/by-exam/{id}
  // Returns all questions with is_correct flags and explanations — not rate-limited.
  try {
    const byExam = await fetchAPI<any>(
      `/exams/question/by-exam/${examId}`,
      {},
      API_BASE_URL
    );
    const list = Array.isArray(byExam) ? byExam : (byExam?.data || byExam?.questions || []);
    if (Array.isArray(list) && list.length > 0 && extractData(list)) return dataById;
  } catch {
    // Fall through.
  }

  // Priority 2: Unversioned /api/exams/{id}/questions — not rate-limited.
  try {
    const res = await fetchAPI<any>(`/exams/${examId}/questions`, {}, API_BASE_URL);
    const list = extractQuestionsArray(res);
    if (list.length > 0 && extractData(list)) return dataById;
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
    if (Array.isArray(items)) extractData(items);
  } catch {
    // Mirror unreachable.
  }

  return dataById;
};

/**
 * Answer keys for an exam, resolved from the dedicated mirror endpoints.
 * Returns question id → 0-based option index.
 */
export const fetchMirrorAnswerKeys = async (
  examId: string | number
): Promise<Map<number, number>> => {
  const data = await fetchMirrorQuestionData(examId);
  const keysById = new Map<number, number>();
  data.forEach((val, id) => {
    if (val.correctIndex >= 0) {
      keysById.set(id, val.correctIndex);
    }
  });
  return keysById;
};
