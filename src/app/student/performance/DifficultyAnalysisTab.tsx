"use client";

import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Target } from 'lucide-react';
import { EmptyNote, PanelHeading, ProgressBar, formatCount, accuracyText } from './performanceParts';

interface DifficultyStats {
  total: number;
  correct: number;
  accuracy?: number;
}
type DifficultyData = Record<string, DifficultyStats>;

const LEVELS = [
  { id: 'easy', label: 'Easy', description: 'Build accuracy and avoid losing marks on foundational questions.', tone: 'text-emerald-700' },
  { id: 'medium', label: 'Medium', description: 'Strengthen understanding and practise applying concepts.', tone: 'text-amber-700' },
  { id: 'difficult', label: 'Difficult', description: 'Work through challenging concepts and practise multi-step questions.', tone: 'text-rose-700' },
] as const;

type DifficultyLevel = (typeof LEVELS)[number]['id'];

function canonicalLevel(raw: string): DifficultyLevel | null {
  const value = raw.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\\s+/g, ' ');
  if (/^(easy|basic|low|beginner)( difficulty)?$/.test(value)) return 'easy';
  if (/^(medium|moderate|intermediate)( difficulty)?$/.test(value)) return 'medium';
  if (/^(hard|difficult|advanced|high)( difficulty)?$/.test(value)) return 'difficult';
  return null;
}

export default function DifficultyAnalysisTab({ data }: { data: DifficultyData }) {
  const summary = useMemo(() => {
    const totals: Record<string, { total: number; correct: number }> = {
      easy: { total: 0, correct: 0 },
      medium: { total: 0, correct: 0 },
      difficult: { total: 0, correct: 0 },
    };
    Object.entries(data || {}).forEach(([rawLevel, stats]) => {
      const level = canonicalLevel(rawLevel);
      if (!level || !stats) return;
      // Backend insights currently returns answered; tolerate total for
      // compatibility with any cached/older API payload.
      const total = Math.max(0, Number(stats.total ?? (stats as any).answered) || 0);
      const correct = Math.min(total, Math.max(0, Number(stats.correct) || 0));
      switch (level) {
        case 'easy':
          totals.easy.total += total;
          totals.easy.correct += correct;
          break;
        case 'medium':
          totals.medium.total += total;
          totals.medium.correct += correct;
          break;
        case 'difficult':
          totals.difficult.total += total;
          totals.difficult.correct += correct;
          break;
      }
    });
    return LEVELS.map((level) => {
      const item = totals[level.id];
      const missed = Math.max(0, item.total - item.correct);
      return { ...level, ...item, missed, accuracy: item.total ? Math.round((item.correct / item.total) * 100) : 0 };
    });
  }, [data]);

  const attempted = summary.reduce((sum, level) => sum + level.total, 0);
  const missed = summary.reduce((sum, level) => sum + level.missed, 0);
  const hasData = attempted > 0;
  const focus = [...summary].filter((level) => level.total > 0).sort((a, b) => {
    if (b.missed !== a.missed) return b.missed - a.missed;
    return a.accuracy - b.accuracy;
  })[0];

  if (!hasData) {
    return (
      <div>
        <PanelHeading title="Question difficulty" hint="Based on questions you have attempted" />
        <EmptyNote>No question-difficulty results are available yet. Attempt questions with difficulty labels to see how you perform on easy, medium and difficult questions.</EmptyNote>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="difficulty-analysis">
      <div>
        <PanelHeading title="Question difficulty" hint="Based on questions you have attempted" />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="border border-line bg-white p-4">
            <p className="text-xs font-medium text-ink-soft">Questions attempted</p>
            <p className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{formatCount(attempted)}</p>
          </div>
          <div className="border border-line bg-white p-4">
            <p className="text-xs font-medium text-ink-soft">Questions missed</p>
            <p className="font-display mt-1 text-3xl font-bold tabular-nums text-rose-600">{formatCount(missed)}</p>
          </div>
          <div className="border border-line bg-white p-4">
            <p className="text-xs font-medium text-ink-soft">Overall accuracy</p>
            <p className={`font-display mt-1 text-3xl font-bold tabular-nums ${accuracyText(((attempted - missed) / attempted) * 100)}`}>{Math.round(((attempted - missed) / attempted) * 100)}%</p>
          </div>
        </div>
      </div>

      <section>
        <PanelHeading title="Where you are losing marks" hint="Missed questions by difficulty" />
        <div className="space-y-3">
          {summary.map((level) => (
            <article key={level.id} className="border border-line bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-ink">{level.label} questions</h4>
                  <p className="mt-1 text-sm text-ink-soft">{formatCount(level.missed)} missed out of {formatCount(level.total)} attempted</p>
                </div>
                <div className="text-right">
                  <p className={`font-display text-2xl font-bold tabular-nums ${accuracyText(level.accuracy)}`}>{level.accuracy}%</p>
                  <p className="text-xs text-ink-soft">accuracy</p>
                </div>
              </div>
              <div className="mt-3">
                <ProgressBar value={level.accuracy} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-soft">
                <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> {formatCount(level.correct)} correct</span>
                <span className="inline-flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> {formatCount(level.missed)} missed</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border border-line bg-white p-4 sm:p-5">
        <h3 className="flex items-center gap-2 font-semibold text-ink"><Target className="h-4 w-4 text-primary" aria-hidden="true" /> What you should improve</h3>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
          {summary.filter((level) => level.total > 0).map((level) => (
            <p key={level.id}>
              {level.missed > 0 ? (
                <>
                  You missed <strong className="text-ink">{formatCount(level.missed)} {level.label.toLowerCase()}</strong> {level.missed === 1 ? 'question' : 'questions'} out of {formatCount(level.total)} attempted ({level.accuracy}% accuracy). {level.description}
                </>
              ) : (
                <>You answered all {formatCount(level.total)} attempted {level.label.toLowerCase()} {level.total === 1 ? 'question' : 'questions'} correctly. Keep this level consistent.</>
              )}
            </p>
          ))}
        </div>
        {focus && focus.missed > 0 && (
          <div className="mt-4 border-l-4 border-gold bg-mist px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Recommended priority</p>
            <p className="mt-1 text-sm font-semibold text-ink">Start by reviewing {focus.label.toLowerCase()} questions.</p>
            <p className="mt-1 text-sm text-ink-soft">This is the difficulty level where you missed the most questions. Review the explanations for those mistakes, then practise another set at the same level.</p>
          </div>
        )}
      </section>
      <p className="text-xs leading-relaxed text-ink-soft">This analysis counts recorded correct and incorrect outcomes for attempted questions with a recognised difficulty label. Questions without a recognised difficulty label are not included.</p>
    </div>
  );
}
