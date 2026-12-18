"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, RefreshCw, Trophy } from "lucide-react";
import { fetchAPI } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";

type QuizCard = { id: number; title: string; description?: string | null; quiz_type: string; duration_seconds?: number | null; questions_count: number; xp_reward?: number };
type QuizQuestion = { id: number; question_text: string; question_type: "single_choice" | "multiple_choice"; points: number; options: { id: number; text: string }[] };
type QuizResult = { attempt_id: number; score: number; max_score: number; correct_count: number; total_questions: number; duration_seconds: number; gamification?: { xp_earned: number; daily_participation_current: number; consecutive_correct_current: number }; answers: { question_id: number; question_text: string; is_correct: boolean; explanation?: string | null; correct_option_ids?: number[] }[] };

export default function QuizHubPage() {
  const router = useRouter();
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizCard[]>([]);
  const [streak, setStreak] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeQuiz, setActiveQuiz] = useState<QuizCard | null>(null);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selected, setSelected] = useState<Record<number, number[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadQuizzes = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [response, streakResponse, leaderboardResponse]: any[] = await Promise.all([
        fetchAPI("/standalone-quizzes"),
        fetchAPI("/standalone-quizzes/my/streak").catch(() => null),
        fetchAPI("/standalone-quizzes/leaderboard").catch(() => null),
      ]);
      const rows = response?.data?.data ?? response?.data ?? [];
      setQuizzes(Array.isArray(rows) ? rows : []);
      setStreak(streakResponse?.data ?? null);
      setLeaderboard(Array.isArray(leaderboardResponse?.data) ? leaderboardResponse.data.slice(0, 5) : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Quizzes could not be loaded.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) router.replace("/login?redirect=%2Fquiz-hub");
    if (!authLoading && isLoggedIn) void loadQuizzes();
  }, [authLoading, isLoggedIn, router, loadQuizzes]);

  useEffect(() => {
    if (!isLoggedIn || loading || activeQuiz || result) return;
    let cancelled = false;
    const resumeInProgress = async () => {
      try {
        const historyResponse: any = await fetchAPI("/standalone-quizzes/history");
        const rows = historyResponse?.data?.data ?? historyResponse?.data ?? [];
        const current = Array.isArray(rows) ? rows.find((item: any) => item.status === "in_progress") : null;
        if (!current) return;
        const response: any = await fetchAPI(`/standalone-quizzes/attempts/${current.id}`);
        if (cancelled || !response?.questions) return;
        const quiz = quizzes.find((item) => item.id === Number(current.quiz_id)) ?? {
          id: Number(current.quiz_id),
          title: current.quiz?.title ?? "Continue your Quiz",
          quiz_type: "practice",
          questions_count: Number(current.total_questions ?? response.questions.length),
        };
        const restored: Record<number, number[]> = {};
        (response?.saved_answers ?? []).forEach((answer: any) => { restored[Number(answer.question_id)] = answer.selected_option_ids ?? []; });
        setActiveQuiz(quiz);
        setAttemptId(Number(current.id));
        setQuestions(response.questions);
        setSelected(restored);
      } catch {
        // Keep the Quiz Hub available if history cannot be reached.
      }
    };
    void resumeInProgress();
    return () => { cancelled = true; };
  }, [isLoggedIn, loading, activeQuiz, result, quizzes]);

  const startQuiz = async (quiz: QuizCard) => {
    setError("");
    try {
      const response: any = await fetchAPI(`/standalone-quizzes/${quiz.id}/start`, { method: "POST" });
      setActiveQuiz(quiz);
      setAttemptId(response?.attempt?.id ?? null);
      setQuestions(response?.questions ?? []);
      const restored: Record<number, number[]> = {};
      (response?.saved_answers ?? []).forEach((answer: any) => { restored[Number(answer.question_id)] = answer.selected_option_ids ?? []; });
      setSelected(restored);
      setResult(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not start this Quiz."); }
  };

  const toggleOption = (question: QuizQuestion, optionId: number) => {
    setSelected((previous) => {
      const current = previous[question.id] ?? [];
      const next = question.question_type === "single_choice"
        ? (current.includes(optionId) ? [] : [optionId])
        : (current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId]);
      return { ...previous, [question.id]: next };
    });
    if (attemptId) {
      const current = selected[question.id] ?? [];
      const next = question.question_type === "single_choice"
        ? (current.includes(optionId) ? [] : [optionId])
        : (current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId]);
      void fetchAPI(`/standalone-quizzes/attempts/${attemptId}/answers`, {
        method: "POST",
        body: JSON.stringify({ question_id: question.id, selected_option_ids: next }),
      }).catch((e) => setError(e instanceof Error ? e.message : "Your answer could not be saved. Check your connection."));
    }
  };

  const submitQuiz = async () => {
    if (!attemptId || submitting) return;
    setSubmitting(true); setError("");
    try {
      const answers = questions.map((question) => ({
        question_id: question.id,
        selected_option_ids: selected[question.id] ?? [],
      }));
      const response: any = await fetchAPI(`/standalone-quizzes/attempts/${attemptId}/submit`, {
        method: "POST", body: JSON.stringify({ answers }),
      });
      setResult(response?.result ?? null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit your answers."); }
    finally { setSubmitting(false); }
  };

  if (authLoading || (!isLoggedIn && !user)) return <main className="mx-auto max-w-5xl p-6">Loading your Quiz space…</main>;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="rounded-2xl bg-gradient-to-br from-violet-900 to-violet-600 p-6 text-white sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-violet-200">OFIJAN · QUIZ HUB</p>
        <h1 className="mt-2 text-3xl font-bold">Practice. Compete. Improve.</h1>
        <p className="mt-2 max-w-xl text-sm text-violet-100">A new independent Quiz experience, separate from the regular Exam system.</p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {streak && <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-gray-500">Daily participation streak</p><p className="mt-1 text-2xl font-bold text-violet-700">{streak.daily_participation_current ?? 0} days</p><p className="text-xs text-gray-500">Best: {streak.daily_participation_best ?? 0} days</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-gray-500">Consecutive correct answers</p><p className="mt-1 text-2xl font-bold text-violet-700">{streak.consecutive_correct_current ?? 0}</p><p className="text-xs text-gray-500">Best: {streak.consecutive_correct_best ?? 0}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-xs text-gray-500">Quiz XP leaderboard</p>{leaderboard.length ? leaderboard.map((entry) => <p key={entry.user_id} className="mt-1 flex justify-between gap-2 text-sm"><span>{entry.rank}. {entry.name}</span><strong>{entry.total_xp} XP</strong></p>) : <p className="mt-2 text-sm text-gray-500">No XP earned yet.</p>}</div>
      </section>}
\n      {!activeQuiz && !result && (
        <section className="space-y-4">
          <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Available quizzes</h2><button onClick={() => void loadQuizzes()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><RefreshCw size={15}/> Refresh</button></div>
          {loading ? <p className="text-sm text-gray-500">Loading quizzes…</p> : quizzes.length === 0 ? <p className="rounded-xl border p-6 text-sm text-gray-500">No published standalone quizzes are available right now.</p> : <div className="grid gap-4 sm:grid-cols-2">
            {quizzes.map((quiz) => <article key={quiz.id} className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold capitalize text-violet-700">{quiz.quiz_type}</span><span className="text-xs text-gray-500">{quiz.questions_count} questions</span></div>
              <h3 className="mt-3 text-lg font-bold">{quiz.title}</h3>
              {quiz.description && <p className="mt-2 line-clamp-3 text-sm text-gray-600">{quiz.description}</p>}
              <div className="mt-4 flex items-center justify-between"><span className="text-xs text-gray-500">{quiz.xp_reward ? `Earn ${quiz.xp_reward} XP` : "Practice at your own pace"}</span><button onClick={() => void startQuiz(quiz)} className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white"><Play size={15}/> Start Quiz</button></div>
            </article>)}
          </div>}
        </section>
      )}

      {activeQuiz && !result && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-violet-700">Standalone Quiz</p><h2 className="text-2xl font-bold">{activeQuiz.title}</h2></div><span className="rounded-full bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700">Self-paced practice</span></div>
          {questions.map((question, index) => <article key={question.id} className="rounded-xl border bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">Question {index + 1} · {question.points} point(s)</p>
            <h3 className="mt-2 whitespace-pre-wrap text-lg font-semibold">{question.question_text}</h3>
            <div className="mt-4 grid gap-2">
              {question.options.map((option, optionIndex) => {
                const checked = (selected[question.id] ?? []).includes(option.id);
                return <button key={option.id} type="button" aria-pressed={checked} onClick={() => toggleOption(question, option.id)} className={`flex items-center gap-3 rounded-lg border p-3 text-left text-sm transition ${checked ? "border-violet-600 bg-violet-50" : "hover:border-violet-300"}`}>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold">{String.fromCharCode(65 + optionIndex)}</span><span>{option.text}</span>
                </button>;
              })}
            </div>
          </article>)}
          <div className="flex justify-end"><button disabled={submitting || questions.length === 0} onClick={() => void submitQuiz()} className="rounded-lg bg-violet-700 px-6 py-3 font-semibold text-white disabled:opacity-50">{submitting ? "Submitting…" : "Submit answers"}</button></div>
        </section>
      )}

      {result && (
        <section className="space-y-5">
          <div className="rounded-2xl border bg-white p-6 text-center shadow-sm"><Trophy className="mx-auto text-amber-500" size={36}/><h2 className="mt-2 text-2xl font-bold">Quiz completed</h2><p className="mt-3 text-4xl font-extrabold text-violet-700">{result.score} / {result.max_score}</p><p className="mt-2 text-sm text-gray-600">{result.correct_count} correct out of {result.total_questions} questions · {result.duration_seconds}s</p>{result.gamification && <p className="mt-2 text-sm font-semibold text-violet-700">+{result.gamification.xp_earned} XP · {result.gamification.daily_participation_current}-day participation streak · {result.gamification.consecutive_correct_current} consecutive correct</p>}</div>
          {result.answers.map((answer) => <article key={answer.question_id} className="rounded-xl border p-4"><h3 className="font-semibold">{answer.question_text}</h3><p className={`mt-2 text-sm font-medium ${answer.is_correct ? "text-emerald-700" : "text-red-700"}`}>{answer.is_correct ? "Correct" : "Review this question"}</p>{answer.explanation && <p className="mt-2 text-sm text-gray-600">{answer.explanation}</p>}</article>)}
          <button onClick={() => { setActiveQuiz(null); setAttemptId(null); setQuestions([]); setResult(null); void loadQuizzes(); }} className="rounded-lg bg-violet-700 px-5 py-3 font-semibold text-white">Back to Quiz Hub</button>
        </section>
      )}
    </main>
  );
}
