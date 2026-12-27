"use client";

import React from 'react';
import {
  PanelHeading, EmptyNote, PanelLoading, LEDGER, LEDGER_ROW, ProgressBar, accuracyText, formatTime,
} from './performanceParts';

function pct(value: unknown): string {
  return typeof value === 'number' ? `${value}%` : 'Not enough data';
}

function Figure({ label, value, detail }: { label: string; value: React.ReactNode; detail?: string }) {
  return (
    <div className="border border-line bg-white p-4 sm:p-5">
      <p className="text-xs text-ink-soft">{label}</p>
      <p className="font-display mt-1 text-2xl font-bold tabular-nums text-ink">{value}</p>
      {detail && <p className="mt-1 text-xs leading-relaxed text-ink-soft">{detail}</p>}
    </div>
  );
}

export default function LearningInsightsPanel({
  data, loading, error, onRetry,
}: {
  data: any;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading && !data) return <PanelLoading>Calculating your learning insights…</PanelLoading>;
  if (error && !data) {
    return (
      <div className="border border-line bg-white p-5" role="alert">
        <p className="text-sm text-rose-700">{error}</p>
        <button type="button" onClick={onRetry} className="mt-3 border-b border-primary text-sm font-semibold text-primary">Try again</button>
      </div>
    );
  }
  if (!data) return <EmptyNote>Your learning insights are not available yet.</EmptyNote>;

  const mastery = data.mastery ?? {};
  const coverage = data.coverage ?? {};
  const bloom = data.bloom ?? {};
  const difficulty = data.difficulty ?? {};
  const mistakes = data.mistakes ?? {};
  const progress = data.progress ?? {};
  const plan = data.study_plan ?? {};
  const time = data.time ?? {};
  const quality = data.data_quality ?? {};
  const strongest = mastery.strongest_topics ?? [];
  const weakest = mastery.weakest_topics ?? [];
  const hidden = mastery.hidden_weak_subtopics ?? [];
  const nextActions = data.next_actions ?? [];

  return (
    <div className="space-y-10">
      <section>
        <PanelHeading title="Your learning picture" hint="Based on graded questions and your latest answer per question" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Figure label="Question-bank coverage" value={pct(coverage.question_bank?.coverage_percentage)} detail={`${coverage.question_bank?.attempted_questions ?? 0} of ${coverage.question_bank?.available_questions ?? 0} available questions`} />
          <Figure label="Questions attempted" value={quality.distinct_questions_attempted ?? 0} detail="Distinct questions, not retries" />
          <Figure label="Current study streak" value={`${data.habits?.current_streak_days ?? 0} days`} detail={`${data.habits?.active_days_last_7_days ?? 0} active days in the last 7`} />
          <Figure label="Average time per question" value={time.average_seconds_per_question == null ? '—' : formatTime(Math.round(time.average_seconds_per_question))} detail={`${quality.timing_coverage_percentage ?? 0}% of graded answers have timing data`} />
          <Figure label="Estimated exam duration" value={time.estimated_exam_duration_seconds == null ? '—' : formatTime(time.estimated_exam_duration_seconds)} detail={time.typical_exam_question_count == null ? 'Needs timed answers and completed exam history' : `Based on about ${time.typical_exam_question_count} questions`} />
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <PanelHeading title="Topics to strengthen" hint="At least 10 distinct questions" />
          {weakest.length ? (
            <ul className={LEDGER}>
              {weakest.map((topic: any) => (
                <li key={topic.id} className={`${LEDGER_ROW} px-4 py-3.5 sm:px-5`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-ink">{topic.name}</span>
                    <span className={`font-display text-lg font-bold tabular-nums ${accuracyText(topic.accuracy_percentage)}`}>{pct(topic.accuracy_percentage)}</span>
                  </div>
                  <div className="mt-2"><ProgressBar value={topic.accuracy_percentage ?? 0} /></div>
                  <p className="mt-1 text-xs text-ink-soft">{topic.attempted_questions} of {topic.available_questions} available questions practised</p>
                </li>
              ))}
            </ul>
          ) : <EmptyNote>Not enough topic-level answers yet to identify reliable weak areas.</EmptyNote>}
        </div>
        <div>
          <PanelHeading title="Strongest topics" />
          {strongest.length ? (
            <ul className={LEDGER}>
              {strongest.map((topic: any) => (
                <li key={topic.id} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                  <span className="font-semibold text-ink">{topic.name}</span>
                  <span className="font-display text-lg font-bold tabular-nums text-emerald-700">{pct(topic.accuracy_percentage)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyNote>Strong topics appear after at least 10 distinct graded questions in a topic.</EmptyNote>}
        </div>
      </section>

      <section>
        <PanelHeading title="Coverage by course" hint="Coverage is shown beside mastery" />
        {(coverage.by_course ?? []).length ? (
          <ul className={LEDGER}>
            {(coverage.by_course ?? []).map((course: any) => (
              <li key={course.id} className={`${LEDGER_ROW} grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_12rem_6rem] sm:items-center sm:px-5`}>
                <span className="font-semibold text-ink">{course.name}</span>
                <div><ProgressBar value={course.coverage_percentage ?? 0} /><p className="mt-1 text-xs text-ink-soft">{course.attempted_questions}/{course.available_questions} practised</p></div>
                <span className="text-sm font-semibold tabular-nums text-ink sm:text-right">{pct(course.coverage_percentage)}</span>
              </li>
            ))}
          </ul>
        ) : <EmptyNote>No course-level coverage is available yet.</EmptyNote>}
      </section>

      {hidden.length > 0 && (
        <section>
          <PanelHeading title="Hidden gaps inside stronger topics" />
          <ul className={LEDGER}>
            {hidden.map((item: any) => (
              <li key={item.id} className={`${LEDGER_ROW} flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5`}>
                <span className="font-semibold text-ink">{item.name}</span>
                <span className="text-sm text-rose-700">{pct(item.accuracy_percentage)} accuracy · {item.attempted_questions} questions</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <PanelHeading title="Thinking skills" hint="Bloom's taxonomy" />
          {(bloom.by_level ?? []).length ? (
            <ul className={LEDGER}>
              {bloom.by_level.map((level: any) => (
                <li key={level.level} className={`${LEDGER_ROW} px-4 py-3.5 sm:px-5`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold capitalize text-ink">{level.level}</span>
                    <span className="text-sm font-bold tabular-nums text-ink">{pct(level.accuracy_percentage)}</span>
                  </div>
                  <div className="mt-2"><ProgressBar value={level.accuracy_percentage ?? 0} /></div>
                  <p className="mt-1 text-xs text-ink-soft">{level.attempted_questions} distinct questions · {level.sample_status.replace('_', ' ')}</p>
                </li>
              ))}
            </ul>
          ) : <EmptyNote>Bloom-level insights need tagged questions and graded answers.</EmptyNote>}
          {bloom.next_level_to_practice && <p className="mt-3 text-sm text-ink-soft">Next thinking level to practise: <span className="font-semibold capitalize text-ink">{bloom.next_level_to_practice}</span>.</p>}
          {bloom.memorizer_pattern && <p className="mt-3 text-sm text-amber-800">Your current pattern suggests Remember is stronger than Analyze. Practise explaining and analysing, not only recalling.</p>}
          {(bloom.by_course ?? []).length > 0 && (
            <div className="mt-6">
              <PanelHeading title="Bloom levels by course" />
              <ul className={LEDGER}>
                {bloom.by_course.map((course: any) => (
                  <li key={course.course_id} className={`${LEDGER_ROW} px-4 py-3.5 sm:px-5`}>
                    <p className="font-semibold text-ink">{course.course_name}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {course.levels.map((level: any) => (
                        <span key={level.level} className="text-xs capitalize text-ink-soft">{level.level}: <strong className="text-ink">{pct(level.accuracy_percentage)}</strong> ({level.attempted_questions})</span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div>
          <PanelHeading title="Question difficulty" />
          {(difficulty.by_level ?? []).length ? (
            <ul className={LEDGER}>
              {difficulty.by_level.map((level: any) => (
                <li key={level.level} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                  <div><p className="font-semibold capitalize text-ink">{level.level}</p><p className="text-xs text-ink-soft">{level.attempted_questions} distinct questions</p></div>
                  <span className="font-display text-lg font-bold tabular-nums text-ink">{pct(level.accuracy_percentage)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyNote>Difficulty insights need tagged questions and graded answers.</EmptyNote>}
          <p className="mt-3 text-sm text-ink-soft">Comfort level: <span className="font-semibold capitalize text-ink">{difficulty.comfort_level ?? 'Not enough data'}</span>. Suggested next level: <span className="font-semibold capitalize text-ink">{difficulty.recommended_next_difficulty ?? 'Not enough data'}</span>.</p>
        </div>
      </section>

      <section>
        <PanelHeading title="Weighted mastery readiness" hint="A mastery estimate, not a pass probability" />
        {data.readiness?.status === 'available' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Figure label="Weighted mastery" value={pct(data.readiness.readiness_percentage)} detail="Calculated using validated active blueprint weights" />
              <Figure label="Coverage of weighted courses" value={pct(data.readiness.coverage?.coverage_percentage)} detail={`${data.readiness.coverage?.attempted_questions ?? 0} of ${data.readiness.coverage?.available_questions ?? 0} questions attempted`} />
            </div>
            <ul className={`${LEDGER} mt-4`}>
              {(data.readiness.course_breakdown ?? []).map((course: any) => (
                <li key={course.course_id} className={`${LEDGER_ROW} grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_5rem_5rem_5rem] sm:items-center sm:px-5`}>
                  <div><p className="font-semibold text-ink">{course.course_name}</p><p className="text-xs text-ink-soft">{course.attempted_questions}/{course.available_questions} questions</p></div>
                  <span className="text-sm tabular-nums text-ink">{course.weight_percentage}% weight</span>
                  <span className="text-sm tabular-nums text-ink">{pct(course.mastery_percentage)} mastery</span>
                  <span className="text-sm tabular-nums text-ink">{pct(course.coverage_percentage)} coverage</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <EmptyNote>{data.readiness?.reason ?? 'Weighted readiness is unavailable until a valid active department blueprint is available.'}</EmptyNote>
        )}
      </section>

      <section>
        <PanelHeading title="Mistake patterns" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Figure label="Fixed mistakes" value={mistakes.fixed_mistake_questions ?? 0} />
          <Figure label="Repeated misses" value={mistakes.repeated_miss_questions ?? 0} />
          <Figure label="Not retried" value={mistakes.not_retried_questions ?? 0} />
          <Figure label="Forgotten answers" value={mistakes.forgotten_questions ?? 0} />
        </div>
        {(mistakes.mistake_hotspots ?? []).length > 0 && (
          <ul className={`${LEDGER} mt-4`}>
            {mistakes.mistake_hotspots.map((topic: any) => (
              <li key={topic.topic_id} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                <span className="font-semibold text-ink">{topic.topic_name}</span>
                <span className="text-sm text-ink-soft">{topic.latest_wrong_questions} latest wrong</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <PanelHeading title="How you compare" hint="Cohort results are hidden unless at least 20 eligible students are included" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Figure
            label="Overall percentile"
            value={data.comparisons?.overall_percentile?.value == null ? '—' : `${data.comparisons.overall_percentile.value}%`}
            detail={data.comparisons?.overall_percentile?.cohort_size ? `Same question bank · ${data.comparisons.overall_percentile.cohort_size} eligible students` : (data.comparisons?.overall_percentile?.reason ?? 'Not enough data')}
          />
          <Figure
            label="Department average"
            value={pct(data.comparisons?.department_average?.accuracy_percentage)}
            detail={data.comparisons?.department_average?.cohort_size ? `You: ${data.comparisons.department_average.student_accuracy}% · ${data.comparisons.department_average.cohort_size} eligible students` : (data.comparisons?.department_average?.reason ?? 'Not enough data')}
          />
          <Figure
            label="University average"
            value={pct(data.comparisons?.university_average?.accuracy_percentage)}
            detail={data.comparisons?.university_average?.cohort_size ? `You: ${data.comparisons.university_average.student_accuracy}% · ${data.comparisons.university_average.cohort_size} eligible students` : (data.comparisons?.university_average?.reason ?? 'Not enough data')}
          />
        </div>
        {(data.comparisons?.hard_for_everyone ?? []).length > 0 && (
          <div className="mt-5">
            <PanelHeading title="Questions many students find difficult" hint="At least 20 students per question; below 40% correct" />
            <ul className={LEDGER}>
              {data.comparisons.hard_for_everyone.map((topic: any) => (
                <li key={topic.topic_id} className={`${LEDGER_ROW} flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5`}>
                  <span className="font-semibold text-ink">{topic.topic_name}</span>
                  <span className="text-xs text-ink-soft">{topic.hard_question_count} difficult questions · {pct(topic.average_correct_percentage)} correct on average</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <PanelHeading title="Suggested revision dates" hint="The interval grows after consecutive correct answers" />
        {(data.revision?.topics ?? []).length ? (
          <>
            <ul className={LEDGER}>
              {data.revision.topics.slice(0, 8).map((topic: any) => (
                <li key={topic.topic_id} className={`${LEDGER_ROW} flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5`}>
                  <div><p className="font-semibold text-ink">{topic.topic_name}</p><p className="text-xs text-ink-soft">{topic.questions_tracked} questions tracked · {topic.questions_due} due</p></div>
                  <span className="text-sm font-semibold tabular-nums text-ink">{topic.next_revision_date}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-soft">Initial schedule: 1, 3, 7, 14, then 30 days after consecutive correct answers. An incorrect latest answer makes that question due today.</p>
          </>
        ) : <EmptyNote>Revision dates appear after you have graded answers in tagged topics.</EmptyNote>}
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <PanelHeading title="Progress over time" />
          {(progress.weekly_accuracy ?? []).length ? (
            <ul className={LEDGER}>
              {progress.weekly_accuracy.slice(-8).map((week: any) => (
                <li key={week.period_start} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                  <span className="text-sm text-ink-soft">{week.period_start}</span>
                  <span className="font-semibold tabular-nums text-ink">{pct(week.accuracy_percentage)} · {week.distinct_questions} questions</span>
                </li>
              ))}
            </ul>
          ) : <EmptyNote>Weekly trends appear after you practise.</EmptyNote>}
        </div>
        <div>
          <PanelHeading title="Study plan progress" />
          {plan.status === 'active' ? (
            <div className="border border-line bg-white p-5">
              <div className="flex items-center justify-between gap-3"><span className="font-semibold text-ink">Plan completion</span><span className="font-bold tabular-nums text-ink">{pct(plan.completion_percentage)}</span></div>
              <div className="mt-2"><ProgressBar value={plan.completion_percentage ?? 0} /></div>
              <p className="mt-2 text-sm text-ink-soft">{plan.completed_tasks} of {plan.total_tasks} tasks complete · {plan.overdue_tasks} overdue</p>
              <p className="mt-3 text-sm text-ink-soft">Daily target: <span className="font-semibold text-ink">{plan.daily_target_tasks ?? '—'} tasks</span>. Finish estimate: <span className="font-semibold text-ink">{plan.estimated_finish_date ?? 'Not enough recent activity'}</span>.</p>
            </div>
          ) : <EmptyNote>Create or activate a study plan to see your schedule progress here.</EmptyNote>}
        </div>
      </section>

      {plan.status === 'active' && (plan.plan_reorder ?? []).length > 0 && (
        <section>
          <PanelHeading title="Your next 7 study tasks" hint="Overdue and higher-gap tasks appear first" />
          <ol className={LEDGER}>
            {plan.last_week_plan.map((task: any, index: number) => (
              <li key={task.task_id} className={`${LEDGER_ROW} flex items-start gap-4 px-4 py-3.5 sm:px-5`}>
                <span className="font-display text-lg font-bold text-ink-soft">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{task.title}</p>
                  <p className="mt-1 text-xs text-ink-soft">{task.target_type ?? 'Study task'} · {task.status.replace('_', ' ')}{task.overdue ? ' · overdue' : ''}</p>
                  <p className="mt-1 text-xs text-ink-soft">Mastery {pct(task.mastery_percentage)} · Weight {task.weight} · Priority score {task.priority_score}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section>
        <PanelHeading title="Your next actions" hint="Prioritized by validated blueprint weights when available" />
        {nextActions.length ? (
          <ol className={LEDGER}>
            {nextActions.map((action: any, index: number) => (
              <li key={action.topic_id ?? action.course_id} className={`${LEDGER_ROW} flex gap-4 px-4 py-4 sm:px-5`}>
                <span className="font-display text-xl font-bold text-ink-soft">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{action.topic_name ?? action.course_name}</p>
                  <p className="mt-1 text-sm text-ink-soft">Mastery {pct(action.mastery_percentage)} · Coverage {pct(action.coverage_percentage)}{action.weight_percentage != null ? ` · Weight ${action.weight_percentage}%` : ''}</p>
                  <p className="mt-1 text-xs text-ink-soft">{action.reason}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : <EmptyNote>No priority topic is ready to recommend yet.</EmptyNote>}
      </section>

      <p className="text-xs leading-relaxed text-ink-soft">These insights describe your recorded practice; they do not predict a pass result. Some comparisons remain hidden until there is enough reliable, de-identified cohort data.</p>
      {error && <p className="text-sm text-rose-700" role="status">{error}</p>}
      <button type="button" onClick={onRetry} className="border-b border-primary text-sm font-semibold text-primary">Refresh insights</button>
    </div>
  );
}
