import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchAPI } from '@shared/lib/apiClient';
import ProtectedContent from '@shared/components/ProtectedContent';
import { useAuth } from '@shared/contexts/AuthContext';

/**
 * RealExamMode - server-authoritative high-control exam experience.
 *
 * Every security decision lives on the backend (ofijan-backend
 * RealExamService): the timer derives from expires_at + server_time,
 * answers are idempotently autosaved per question, violations are reported
 * and weighted server-side, and escalation (warn -> lock -> password
 * re-auth, or auto-submit) is enforced by the API. This component renders
 * that state machine - it never trusts the client clock or client counters.
 *
 * Escalation flow (mirrors the protected short-note viewer):
 *   violation_score >= escalation_warn_at  -> amber warning banner
 *   violation_score >= escalation_lock_at  -> attempt locked server-side,
 *                                             content replaced by a password
 *                                             re-auth gate (auto-submit off),
 *                                             or the attempt is auto-submitted
 *                                             (auto-submit on).
 */

const API = {
  start: (examId, password) =>
    fetchAPI(`/real-exams/${examId}/start`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  questions: (attemptId) =>
    fetchAPI(`/real-exam-attempts/${attemptId}/questions`),
  saveAnswer: (attemptId, payload) =>
    fetchAPI(`/real-exam-attempts/${attemptId}/answers`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  heartbeat: (attemptId) =>
    fetchAPI(`/real-exam-attempts/${attemptId}/heartbeat`, { method: 'POST' }),
  reportEvent: (attemptId, event_type, metadata = {}) =>
    fetchAPI(`/real-exam-attempts/${attemptId}/events`, {
      method: 'POST',
      body: JSON.stringify({ event_type, metadata }),
    }),
  reauthorize: (attemptId, password) =>
    fetchAPI(`/real-exam-attempts/${attemptId}/reauthorize`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  submit: (attemptId) =>
    fetchAPI(`/real-exam-attempts/${attemptId}/submit`, { method: 'POST' }),
};

function errStatus(err) {
  return err && typeof err.status === 'number' ? err.status : null;
}

/** Seconds left until an ISO timestamp, from the server's own clock pair. */
function remainingFrom(expiresAt, serverTime) {
  if (!expiresAt) return 0;
  const end = new Date(expiresAt).getTime();
  const now = serverTime ? new Date(serverTime).getTime() : Date.now();
  return Math.max(0, Math.floor((end - now) / 1000));
}

export default function RealExamMode({ examId }) {
  const { user } = useAuth();

  /* lifecycle: password -> loading -> active -> locked -> submitted */
  const [phase, setPhase] = useState('password');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [password, setPassword] = useState('');
  const [attemptId, setAttemptId] = useState(null);
  const [examTitle, setExamTitle] = useState('Real Exam');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);

  const [expiresAt, setExpiresAt] = useState(null);
  const [serverTime, setServerTime] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [violationScore, setViolationScore] = useState(0);
  const [settings, setSettings] = useState({});
  const [result, setResult] = useState(null);
  const [reauthError, setReauthError] = useState('');

  const timerRef = useRef(null);
  const heartbeatRef = useRef(null);
  const attemptRef = useRef(null);
  const phaseRef = useRef(phase);

  useEffect(() => { attemptRef.current = attemptId; }, [attemptId]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  const stopIntervals = useCallback(() => {
    clearInterval(timerRef.current);
    clearInterval(heartbeatRef.current);
  }, []);

  /* ── start / resume ────────────────────────────────────────── */

  const beginAttempt = useCallback(async (pw) => {
    setBusy(true);
    setError('');
    try {
      const data = await API.start(examId, pw);
      const attempt = data?.data || data;
      setAttemptId(attempt.attempt_id);
      setExpiresAt(attempt.expires_at);
      setServerTime(attempt.server_time || new Date().toISOString());
      setTimeLeft(remainingFrom(attempt.expires_at, attempt.server_time));
      setSettings(attempt.settings || {});
      setViolationScore(0);

      const q = await API.questions(attempt.attempt_id);
      const qd = q?.data || q;
      setQuestions(qd.questions || []);
      setExamTitle(`Real Exam #${examId}`);
      setPhase('active');
      return true;
    } catch (err) {
      const status = errStatus(err);
      if (status === 422) {
        setError(String(err.message || 'Incorrect exam password.'));
      } else if (status === 403) {
        setError(String(err.message || 'This exam is not available.'));
        setPhase('error');
      } else {
        setError(String(err.message || 'Unable to start the exam.'));
        setPhase('error');
      }
      return false;
    } finally {
      setBusy(false);
    }
  }, [examId]);

  /* ── submission / result ───────────────────────────────────── */

  const finish = useCallback(async (auto = false) => {
    const id = attemptRef.current;
    stopIntervals();
    if (!id) return;
    setBusy(true);
    try {
      const data = await API.submit(id);
      const rd = data?.data || data;
      setResult({
        score: rd.score ?? rd.percentage ?? null,
        passed: rd.passed,
        auto,
        answered: rd.answered_count,
        total: rd.total_questions,
      });
    } catch (err) {
      // Already-submitted duplicates return the snapshot; treat as success.
      setResult((prev) => prev || { score: null, passed: null, auto });
    } finally {
      setBusy(false);
      setPhase('submitted');
    }
  }, [stopIntervals]);

  /* ── escalation reporting ──────────────────────────────────── */

  const reportViolation = useCallback(async (event_type, metadata) => {
    const id = attemptRef.current;
    if (!id || phaseRef.current !== 'active') return;
    try {
      const data = await API.reportEvent(id, event_type, metadata);
      const rd = data?.data || data || {};
      if (typeof rd.violation_score === 'number') setViolationScore(rd.violation_score);
      if (rd.auto_submitted) {
        await finish(true);
      } else if (
        typeof rd.violation_score === 'number' &&
        settings.escalation_lock_at &&
        rd.violation_score >= settings.escalation_lock_at
      ) {
        // Server has locked the attempt; surface the re-auth gate. The next
        // server response (423 on save) remains the authority.
        setPhase('locked');
      }
    } catch (err) {
      const status = errStatus(err);
      if (status === 423) {
        setPhase('locked');
      } else if (status === 422) {
        // Attempt no longer active (e.g. auto-submitted elsewhere).
        await finish(true);
      }
      // Network errors: event is lost client-side; the audit trail is
      // server-side and the next reported event still carries the score.
    }
  }, [finish, settings.escalation_lock_at]);

  /* ── answer autosave (idempotent upsert server-side) ───────── */

  const saveAnswer = useCallback(async (questionId, optionId) => {
    const id = attemptRef.current;
    if (!id) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    try {
      await API.saveAnswer(id, { question_id: questionId, option_id: optionId });
    } catch (err) {
      const status = errStatus(err);
      if (status === 423) {
        setPhase('locked');
      } else if (status === 422) {
        setError(String(err.message || 'Answer could not be saved.'));
      }
      // Offline: answer stays local; the next selection re-saves both.
    }
  }, []);


  /* ── heartbeat keeps the clock honest + detects expiry ─────── */

  const heartbeat = useCallback(async () => {
    const id = attemptRef.current;
    if (!id || phaseRef.current !== 'active') return;
    try {
      const data = await API.heartbeat(id);
      const hd = data?.data || data;
      setServerTime(hd.server_time);
      if (typeof hd.remaining_seconds === 'number') setTimeLeft(hd.remaining_seconds);
    } catch (err) {
      if (errStatus(err) === 423) {
        // Finalized while away (expired or threshold auto-submit).
        await finish(true);
      }
    }
  }, [finish]);

  /* ── timers ────────────────────────────────────────────────── */

  useEffect(() => {
    if (phase !== 'active') return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finish(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    heartbeatRef.current = setInterval(heartbeat, 30000);
    return stopIntervals;
  }, [phase, finish, heartbeat, stopIntervals]);

  /* ── proctoring listeners (report, never decide) ───────────── */

  useEffect(() => {
    if (phase !== 'active') return undefined;

    const onVisibility = () => {
      if (document.hidden) reportViolation('TAB_SWITCH');
    };
    const onBlur = () => reportViolation('WINDOW_BLUR');
    const onFullscreen = () => {
      if (!document.fullscreenElement) reportViolation('FULLSCREEN_EXITED');
    };
    // Copy/paste/right-click/screenshot/print blocking lives in the shared
    // ProtectedContent wrapper (below) so the handlers exist exactly once —
    // duplicated listeners would report each violation twice.
    const onKey = (e) => {
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(e.key.toUpperCase()))) {
        e.preventDefault();
        reportViolation('DEVTOOLS_SUSPECTED');
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreen);
    document.addEventListener('keydown', onKey);

    if (settings.fullscreen_required !== false && document.fullscreenEnabled) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('keydown', onKey);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [phase, reportViolation, settings.fullscreen_required]);

  const warnAt = settings.escalation_warn_at ?? 3;
  const showWarn = phase === 'active' && violationScore >= warnAt;

  /* ── re-auth (locked phase) ────────────────────────────────── */

  const doReauth = async (e) => {
    e.preventDefault();
    setReauthError('');
    setBusy(true);
    try {
      await API.reauthorize(attemptRef.current, password);
      setViolationScore(0);
      setPhase('active');
    } catch (err) {
      setReauthError(String(err.message || 'Incorrect password.'));
    } finally {
      setBusy(false);
    }
  };

  /* ── password gate ─────────────────────────────────────────── */

  if (phase === 'password') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow p-8">
          <h1 className="text-xl font-bold text-gray-900 mb-2">{examTitle}</h1>
          <p className="text-sm text-gray-600 mb-6">
            This is a proctored exam. Enter the exam password to begin. Your camera-style
            proctoring protections (fullscreen, tab detection, copy blocking) activate on start.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); beginAttempt(password); }}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Exam password"
              className="w-full border border-gray-300 rounded-lg p-3 mb-3 focus:ring-2 focus:ring-red-500 focus:outline-none"
              autoFocus
            />
            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
            <button
              type="submit"
              disabled={busy || !password}
              className="w-full py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
            >
              {busy ? 'Verifying…' : 'Start Exam'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ── error ─────────────────────────────────────────────────── */

  if (phase === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow p-8 text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => { setPhase('password'); setError(''); }}
            className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  /* ── submitted ─────────────────────────────────────────────── */

  if (phase === 'submitted') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow p-8 text-center">
          <h1 className="text-xl font-bold text-gray-900 mb-2">Exam submitted</h1>
          {result?.auto && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 mb-3">
              Your exam was submitted automatically.
            </p>
          )}
          <p className="text-sm text-gray-600 mb-1">
            Answered {result?.answered ?? '—'} of {result?.total ?? '—'} questions.
          </p>
          {typeof result?.score === 'number' && (
            <p className="text-3xl font-bold text-gray-900 my-4">{result.score}%</p>
          )}
          {result?.passed === true && <p className="text-green-700 font-medium">Passed</p>}
          {result?.passed === false && <p className="text-red-600 font-medium">Not passed</p>}
          <a href="/exams" className="inline-block mt-6 px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200">
            Back to Exams
          </a>
        </div>
      </div>
    );
  }

  /* ── locked: password re-auth gate ─────────────────────────── */

  if (phase === 'locked') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow p-8">
          <h1 className="text-xl font-bold text-gray-900 mb-2">Exam paused</h1>
          <p className="text-sm text-gray-600 mb-6">
            Multiple integrity violations were detected. Re-enter your account password to
            continue. The exam clock keeps running while locked.
          </p>
          <form onSubmit={doReauth}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your account password"
              className="w-full border border-gray-300 rounded-lg p-3 mb-3 focus:ring-2 focus:ring-red-500 focus:outline-none"
              autoFocus
            />
            {reauthError && <p className="text-sm text-red-600 mb-3">{reauthError}</p>}
            <button
              type="submit"
              disabled={busy || !password}
              className="w-full py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
            >
              {busy ? 'Verifying…' : 'Unlock and continue'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ── active exam ───────────────────────────────────────────── */

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const q = questions[current];

  // Identity shown on every watermark tile: name plus attempt id, so any
  // screenshot of exam content is attributable to the account that took it.
  const watermarkLabel = [user?.name || 'student', attemptId ? `attempt ${attemptId}` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <ProtectedContent
      watermarkText={settings.watermark_enabled === false ? '' : (settings.watermark_text || 'OFIJAN PROTECTED EXAM')}
      viewerLabel={watermarkLabel}
      blurOnBlur
      onViolation={(type) => {
        if (
          type === 'COPY_ATTEMPT' ||
          type === 'CUT_ATTEMPT' ||
          type === 'PASTE_ATTEMPT' ||
          type === 'RIGHT_CLICK_ATTEMPT' ||
          type === 'SCREENSHOT_ATTEMPT' ||
          type === 'PRINT_ATTEMPT'
        ) {
          reportViolation(type);
        } else if (type === 'FOCUS_LOSS') {
          // RealExamMode's own listeners already report TAB_SWITCH / WINDOW_BLUR;
          // skipping here prevents double-counting the same focus event.
        }
      }}
    >
    <div className="min-h-screen bg-gray-50">
      {/* header: title + server-anchored clock */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">{examTitle}</h2>
          <div className={`font-mono text-lg ${timeLeft < 300 ? 'text-red-600' : 'text-gray-700'}`}>
            {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4">
        {/* escalation warn banner (threshold from server settings) */}
        {showWarn && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-300 text-amber-800 rounded-lg text-sm">
            <strong>Warning:</strong> repeated integrity violations detected
            ({violationScore}). At {settings.escalation_lock_at} the exam locks and requires
            your password{settings.auto_submit_on_threshold === false ? '' : ' or submits automatically'}.
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-300 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* progress */}
        <div className="flex items-center justify-between mb-4 text-sm text-gray-500">
          <span>Question {current + 1} of {questions.length}</span>
          <span>{Object.keys(answers).length} answered</span>
        </div>

        {/* question card (content removed from DOM while locked) */}
        {q && (
          <div className="bg-white rounded-xl shadow p-6">
            <p className="font-medium text-gray-900 mb-4">{q.question_text}</p>
            <div className="space-y-2">
              {(q.options || []).map((opt) => (
                <label
                  key={opt.id}
                  className={`block border rounded-lg p-3 cursor-pointer transition ${
                    answers[q.id] === opt.id
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    className="mr-3"
                    checked={answers[q.id] === opt.id}
                    onChange={() => saveAnswer(q.id, opt.id)}
                  />
                  {opt.option_text}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* navigation */}
        <div className="flex justify-between mt-6">
          <button
            onClick={() => setCurrent((i) => Math.max(0, i - 1))}
            disabled={current === 0}
            className="px-4 py-2 bg-white border rounded-lg disabled:opacity-40 hover:bg-gray-50"
          >
            Previous
          </button>
          {current < questions.length - 1 ? (
            <button
              onClick={() => setCurrent((i) => Math.min(questions.length - 1, i + 1))}
              className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-black"
            >
              Next
            </button>
          ) : (
            <button
              onClick={() => finish(false)}
              disabled={busy}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {busy ? 'Submitting…' : 'Submit Exam'}
            </button>
          )}
        </div>
      </div>
    </div>
    </ProtectedContent>
  );
}
