"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Loader2, Send } from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import { fetchAPI } from "@shared/lib/apiClient";

type DiagnosticOption = { id: number; text: string; option_text?: string };
type DiagnosticQuestion = {
  id: number;
  question_id: number;
  question_text: string;
  question_type: string;
  points: number;
  course_id: number;
  course_name: string | null;
  difficulty: string | null;
  bloom_level: string | null;
  options: DiagnosticOption[];
  student_answer?: { selected_option_id?: number | null; version?: number } | null;
};
type DiagnosticPayload = {
  success: boolean;
  attempt: { id: number; total_questions: number; status: string; coverage?: any };
  questions: DiagnosticQuestion[];
  coverage?: any;
};

export default function DiagnosticPage() {
  const router = useRouter();
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<DiagnosticQuestion[]>([]);
  const [coverage, setCoverage] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [answerVersions, setAnswerVersions] = useState<Record<number, number>>({});
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const started = await fetchAPI<any>("/student/diagnostic/start", { method: "POST" });
        const id = Number(started?.attempt?.id);
        if (!id) throw new Error("The diagnostic attempt could not be started.");
        const data = await fetchAPI<DiagnosticPayload>(`/student/diagnostic/attempts/${id}/questions`);
        if (!active) return;
        const saved: Record<number, number> = {};
        const savedVersions: Record<number, number> = {};
        for (const q of data.questions || []) {
          const selected = Number(q.student_answer?.selected_option_id);
          if (selected > 0) saved[q.question_id] = selected;
          const version = Number(q.student_answer?.version);
          if (version > 0) savedVersions[q.question_id] = version;
        }
        setAttemptId(id);
        setQuestions(data.questions || []);
        setCoverage(data.coverage || data.attempt?.coverage || null);
        setAnswers(saved);
        setAnswerVersions(savedVersions);
      } catch (e) {
        const apiError = e as { code?: string; data?: { attempt_id?: number } };
        const completedAttemptId = Number(apiError?.data?.attempt_id);
        if (apiError?.code === "DIAGNOSTIC_ALREADY_COMPLETED" && completedAttemptId > 0) {
          router.replace(`/student/diagnostic/result/${completedAttemptId}`);
          return;
        }
        if (active) setError(e instanceof Error ? e.message : "Unable to load your diagnostic.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const current = questions[index];
  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const choose = async (optionId: number) => {
    if (!current || !attemptId || submitting) return;
    const next = { ...answers, [current.question_id]: optionId };
    setAnswers(next);
    setSaving(true);
    try {
      const saved = await fetchAPI<{ saved_answers?: { question_id: number; version: number }[] }>(
        `/student/exams/attempts/${attemptId}/answers/batch`,
        {
          method: "POST",
          body: JSON.stringify({
            answers: [{
              question_id: current.question_id,
              selected_option_id: optionId,
              version: answerVersions[current.question_id] ?? 1,
            }],
          }),
        },
      );
      const version = saved.saved_answers?.find((item) => item.question_id === current.question_id)?.version;
      if (!version) throw new Error("Your answer was not saved. Please try again.");
      setAnswerVersions((previous) => ({ ...previous, [current.question_id]: version }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your answer could not be saved. Please retry.");
    } finally {
      setSaving(false);
    }
  };

  const markUnknown = async () => {
    if (!current || !attemptId || submitting || saving) return;
    setAnswers((previous) => {
      const next = { ...previous };
      delete next[current.question_id];
      return next;
    });
    setSaving(true);
    try {
      const saved = await fetchAPI<{ saved_answers?: { question_id: number; version: number }[] }>(
        `/student/exams/attempts/${attemptId}/answers/batch`,
        {
          method: "POST",
          body: JSON.stringify({
            answers: [{
              question_id: current.question_id,
              selected_option_id: null,
              is_skipped: true,
              version: answerVersions[current.question_id] ?? 1,
            }],
          }),
        },
      );
      const version = saved.saved_answers?.find((item) => item.question_id === current.question_id)?.version;
      if (!version) throw new Error("Your response could not be saved. Please try again.");
      setAnswerVersions((previous) => ({ ...previous, [current.question_id]: version }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your response could not be saved. Please retry.");
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    if (!attemptId || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const payload = questions.map((question) => ({
        question_id: question.question_id,
        selected_option_id: answers[question.question_id] ?? null,
        answer_text: answers[question.question_id] ? undefined : '',
      }));
      await fetchAPI(`/student/exams/attempts/${attemptId}/complete`, {
        method: "POST",
        body: JSON.stringify({ answers: payload }),
      });
      router.replace(`/student/diagnostic/result/${attemptId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The diagnostic could not be submitted. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout>
      <main className="min-h-screen bg-mist px-4 py-8">
        <div className="mx-auto max-w-3xl">
          <Link href="/student/exam" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> Back to exams
          </Link>

          <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm border border-line">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookOpen className="h-5 w-5" /></div>
              <div>
                <h1 className="text-xl font-bold text-ink">Your Exit Exam diagnostic</h1>
                <p className="text-sm text-ink-soft">One randomly selected question from each course in your official department blueprint.</p>
              </div>
            </div>
            {!loading && questions.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 flex justify-between text-xs text-ink-soft">
                  <span>Question {index + 1} of {questions.length}</span>
                  <span>{answeredCount} answered</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
                </div>
              </div>
            )}
          </div>

          {loading && <div className="flex items-center justify-center gap-3 py-20 text-ink-soft"><Loader2 className="h-5 w-5 animate-spin" /> Preparing your diagnostic…</div>}

          {!loading && error && questions.length === 0 && (
            <div className="rounded-xl border border-red-200 bg-white p-5 text-sm text-red-700">
              <div className="mb-2 flex items-center gap-2 font-semibold"><AlertCircle className="h-4 w-4" /> Diagnostic unavailable</div>
              {error}
              <p className="mt-4"><Link href="/student/exam" className="font-semibold text-primary">Return to exams</Link></p>
            </div>
          )}

          {!loading && current && (
            <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">{current.course_name || "Blueprint course"}</p>
                  <h2 className="mt-1 text-base font-bold text-ink">Question {index + 1}</h2>
                </div>
                <div className="flex gap-2 text-xs text-ink-soft">
                  {current.difficulty && <span className="rounded-full bg-mist px-2.5 py-1">{current.difficulty}</span>}
                  {current.bloom_level && <span className="rounded-full bg-mist px-2.5 py-1">{current.bloom_level}</span>}
                </div>
              </div>
              <div className="mb-6 whitespace-pre-wrap text-base leading-7 text-ink">{current.question_text}</div>
              <div className="space-y-3">
                {current.options.map((option, optionIndex) => {
                  const selected = answers[current.question_id] === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={saving || submitting}
                      onClick={() => choose(option.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors ${selected ? "border-primary bg-primary/5" : "border-line hover:border-primary/50"} disabled:opacity-70`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${selected ? "border-primary bg-primary text-white" : "border-line text-ink-soft"}`}>{String.fromCharCode(65 + optionIndex)}</span>
                      <span className="pt-0.5 text-sm leading-6 text-ink">{option.text || option.option_text}</span>
                      {selected && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-primary" />}
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-ink-soft">{saving ? "Saving answer…" : "Your answers are saved as you go. You can leave a question unanswered."}</span>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={markUnknown} disabled={saving || submitting} className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink-soft disabled:opacity-40">I don't know</button>
                  <button type="button" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0 || saving || submitting} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink disabled:opacity-40">Previous</button>
                  {index < questions.length - 1 ? (
                    <button type="button" onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))} disabled={saving || submitting} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Next <ArrowRight className="h-4 w-4" /></button>
                  ) : (
                    <button type="button" onClick={submit} disabled={saving || submitting} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Submit diagnostic
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {coverage?.untested_courses > 0 && (
            <p className="mt-4 text-xs text-amber-700">{coverage.untested_courses} blueprint course(s) could not be tested because an eligible approved question is not available. These courses will be reported as not assessed.</p>
          )}
          {error && questions.length > 0 && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        </div>
      </main>
    </StudentLayout>
  );
}
