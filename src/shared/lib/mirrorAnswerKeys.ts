/**
 * Deprecated security boundary.
 *
 * Student clients must never fetch correct answers or explanations before a
 * question is submitted. Grading and feedback are returned by authenticated
 * submission/result endpoints. These empty helpers remain temporarily so any
 * older imports fail closed rather than querying answer-bearing mirror routes.
 */
export interface MirrorQuestionData {
  correctIndex: number;
  explanation?: string;
  correctAnswerText?: string;
}

export const fetchMirrorQuestionData = async (
  _examId: string | number
): Promise<Map<number, MirrorQuestionData>> => new Map();

export const fetchMirrorAnswerKeys = async (
  _examId: string | number
): Promise<Map<number, number>> => new Map();
