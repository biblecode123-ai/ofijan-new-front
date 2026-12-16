/**
 * Server-side answer saving for in-progress exam attempts.
 *
 * The exam runners keep answers in React state (plus a device copy, see
 * examAutosave.ts) and send them all at submit. These helpers decide which
 * answers to send to the backend's batch-save endpoint while the student
 * works, so a lost device or a closed tab no longer loses them:
 *
 *   POST /student/exams/attempts/{attemptId}/answers/batch
 *   body  { answers: [{ question_id, selected_option_id?, answer_text?, version? }] }  (max 200)
 *   200   { saved_count, skipped_count, saved_answers: [{ question_id, version }], skipped_question_ids }
 *   423   attempt no longer active / time expired — stop saving
 *
 * The backend skips an answer when its stored version is newer than the one
 * sent, so we remember the version it reports for each question and send it
 * back next time.
 *
 * Pure functions only, so they run under node:test.
 */

export interface SyncAnswer {
  question_id: number;
  selected_option_id?: number;
  answer_text?: string;
}

export interface BatchItem extends SyncAnswer {
  version: number;
}

export interface SyncLedger {
  /** question id -> fingerprint of the answer the server last accepted. */
  acked: Record<string, string>;
  /** question id -> the version the server last reported for it. */
  versions: Record<string, number>;
  /** question id -> how many times the server skipped it as a version conflict. */
  conflicts: Record<string, number>;
}

/** Backend limit: `answers` max 200 per request. */
export const MAX_BATCH_SIZE = 200;
/** Backend limit: `answers.*.answer_text` max 10000 characters. */
export const MAX_ANSWER_TEXT = 10000;
/** After this many version conflicts a question is left to the final submit. */
export const MAX_CONFLICT_RETRIES = 3;

export const emptyLedger = (): SyncLedger => ({ acked: {}, versions: {}, conflicts: {} });

const hasText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** True when the answer carries something the server will store. */
export const hasValue = (a: SyncAnswer): boolean =>
  (typeof a.selected_option_id === 'number' && Number.isFinite(a.selected_option_id)) || hasText(a.answer_text);

export const answerFingerprint = (a: SyncAnswer): string =>
  JSON.stringify([a.selected_option_id ?? null, a.answer_text ?? null]);

/**
 * The runners' answer map (question id -> chosen option text / typed text)
 * as batch items. The option id is looked up the same way the final submit
 * does it (by position of the text in `options`).
 */
export function toSyncAnswers(
  questions: Array<{ id: number; options?: string[]; optionIds?: number[] }>,
  answers: Record<number, string | null | undefined>,
): SyncAnswer[] {
  const out: SyncAnswer[] = [];
  for (const q of questions) {
    const qid = Number(q.id);
    if (!Number.isInteger(qid) || qid <= 0) continue;
    const answer = answers[q.id];
    if (!hasText(answer)) continue;
    const optIndex = q.options ? q.options.indexOf(answer) : -1;
    const optionId = optIndex >= 0 ? Number(q.optionIds?.[optIndex]) : NaN;
    out.push({
      question_id: qid,
      answer_text: answer,
      ...(Number.isInteger(optionId) && optionId > 0 ? { selected_option_id: optionId } : {}),
    });
  }
  return out;
}

/** Answers that changed since the server last accepted them and can be sent. */
export function pendingAnswers(current: SyncAnswer[], ledger: SyncLedger): SyncAnswer[] {
  return current.filter((a) => {
    if (!hasValue(a)) return false;
    // Too long for the endpoint's validator (a 422 would stop every save);
    // the final submit still carries it.
    if ((a.answer_text?.length ?? 0) > MAX_ANSWER_TEXT) return false;
    const key = String(a.question_id);
    if ((ledger.conflicts[key] ?? 0) >= MAX_CONFLICT_RETRIES) return false;
    return ledger.acked[key] !== answerFingerprint(a);
  });
}

/** Answers with a value the server has not confirmed (pending or given up on). */
export function unsavedCount(current: SyncAnswer[], ledger: SyncLedger): number {
  return current.filter((a) => hasValue(a) && ledger.acked[String(a.question_id)] !== answerFingerprint(a)).length;
}

/** Request body for one batch (at most MAX_BATCH_SIZE answers). */
export function buildBatchPayload(
  pending: SyncAnswer[],
  ledger: SyncLedger,
  max: number = MAX_BATCH_SIZE,
): { answers: BatchItem[] } {
  return {
    answers: pending.slice(0, Math.max(1, max)).map((a) => ({
      question_id: a.question_id,
      ...(a.selected_option_id !== undefined ? { selected_option_id: a.selected_option_id } : {}),
      ...(a.answer_text !== undefined ? { answer_text: a.answer_text } : {}),
      version: ledger.versions[String(a.question_id)] ?? 1,
    })),
  };
}

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/**
 * Record what the server did with a batch we sent. Returns a new ledger.
 *
 * - saved answers: remember the fingerprint we sent and the new version.
 * - skipped answers (server holds a newer version): bump our version guess
 *   so the next try can win, at most MAX_CONFLICT_RETRIES times.
 * - a 200 without the expected lists: treat everything sent as saved.
 */
export function applyBatchResponse(ledger: SyncLedger, sent: BatchItem[], response: unknown): SyncLedger {
  const next: SyncLedger = {
    acked: { ...ledger.acked },
    versions: { ...ledger.versions },
    conflicts: { ...ledger.conflicts },
  };
  const body = asRecord(response);
  const data = asRecord(body?.data) ?? body;
  const savedList = Array.isArray(data?.saved_answers) ? (data.saved_answers as unknown[]) : null;
  const skippedList = Array.isArray(data?.skipped_question_ids) ? (data.skipped_question_ids as unknown[]) : null;

  const savedVersions = new Map<string, number | null>();
  if (savedList) {
    for (const row of savedList) {
      const r = asRecord(row);
      if (!r) continue;
      const v = Number(r.version);
      savedVersions.set(String(r.question_id), Number.isInteger(v) && v > 0 ? v : null);
    }
  }
  const skipped = new Set((skippedList ?? []).map((id) => String(id)));
  const shapeKnown = savedList !== null || skippedList !== null;

  for (const item of sent) {
    const key = String(item.question_id);
    if (!shapeKnown || savedVersions.has(key)) {
      next.acked[key] = answerFingerprint(item);
      const v = savedVersions.get(key);
      if (typeof v === 'number') next.versions[key] = v;
      delete next.conflicts[key];
    } else if (skipped.has(key)) {
      next.versions[key] = (next.versions[key] ?? item.version ?? 1) + 1;
      next.conflicts[key] = (next.conflicts[key] ?? 0) + 1;
    }
  }
  return next;
}

/**
 * closed       — 423: the attempt is no longer active or its time ran out.
 * rate_limited — 429: wait a minute.
 * rejected     — 401/403/404/422: retrying will not help; stop saving online.
 * retry        — offline, timeout or a server error: back off and try again.
 */
export type SyncErrorKind = 'closed' | 'rate_limited' | 'rejected' | 'retry';

export function classifySyncError(err: unknown): SyncErrorKind {
  const status = Number(asRecord(err)?.status);
  if (status === 423) return 'closed';
  if (status === 429) return 'rate_limited';
  if (status === 401 || status === 403 || status === 404 || status === 422) return 'rejected';
  return 'retry';
}

/** Wait before retry number `failures` (1-based). */
export function retryDelayMs(failures: number, kind: SyncErrorKind): number {
  if (kind === 'rate_limited') return 60_000;
  const n = Math.max(1, Math.floor(failures));
  return Math.min(60_000, 5_000 * 2 ** (n - 1));
}

/**
 * saved   — every answer is on the server.
 * pending — changes are waiting for the next save.
 * saving  — a save is in progress.
 * offline — the last save failed; retrying.
 * partial — some answers could not be saved online; the submit sends them.
 * stopped — the server refused online saving for this attempt.
 * closed  — the attempt is no longer open for answers.
 */
export type SyncStatus = 'idle' | 'saved' | 'pending' | 'saving' | 'offline' | 'partial' | 'stopped' | 'closed';

/** Short, screen-reader friendly text for a status ('' = show nothing). */
export function syncStatusText(status: SyncStatus): string {
  switch (status) {
    case 'saved':
      return 'All answers saved to your account';
    case 'pending':
      return 'Saving your answers shortly';
    case 'saving':
      return 'Saving your answers…';
    case 'offline':
      return 'Not saved online yet — kept on this device, retrying';
    case 'partial':
      return 'Some answers are kept on this device and will be sent when you submit';
    case 'stopped':
      return 'Online saving is off — your answers are kept on this device and sent when you submit';
    case 'closed':
      return 'This attempt no longer accepts answers';
    default:
      return '';
  }
}
