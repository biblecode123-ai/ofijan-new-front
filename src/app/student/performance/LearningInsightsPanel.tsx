"use client";

import React from 'react';
import {
  PanelHeading, EmptyNote, PanelLoading, LEDGER, LEDGER_ROW, ProgressBar, accuracyText, formatTime,
} from './performanceParts';

type Percentage = number | null;

type TopicMetric = {
  id: number;
  name: string;
  accuracy_percentage: Percentage;
  attempted_questions: number;
  available_questions: number;
  coverage_percentage?: Percentage;
};

type CoverageMetric = {
  id: number;
  name: string;
  coverage_percentage: Percentage;
  attempted_questions: number;
  available_questions: number;
};

type BloomLevelMetric = {
  level: string;
  accuracy_percentage: Percentage;
  attempted_questions: number;
  sample_status: string;
};

type DifficultyLevelMetric = {
  level: string;
  accuracy_percentage: Percentage;
  attempted_questions: number;
  sample_status: string;
};

type CourseBloomMetric = {
  course_id: number;
  course_name: string;
  levels: BloomLevelMetric[];
};

type EmpiricalDifficultyMetric = {
  level: string;
  questions: number;
  average_correct_rate: Percentage;
};

type RevisionTopicMetric = {
  topic_id: number;
  topic_name: string;
  questions_tracked: number;
  questions_due: number;
  next_revision_date: string;
};

type PlanTaskMetric = {
  task_id: number;
  title: string;
  target_type: string | null;
  status: string;
  overdue: boolean;
  mastery_percentage: number;
  weight: number;
  priority_score: number;
};

type MockAttemptMetric = {
  attempt_id: number;
  exam_title: string;
  completed_date: string | null;
  attempted_questions: number;
  total_questions: number | null;
  correct_questions: number;
  accuracy_percentage: Percentage;
  by_course: Array<{ course_id: number; course_name: string; attempted_questions: number; accuracy_percentage: Percentage }>;
  by_course_and_bloom: Array<{
    course_id: number;
    course_name: string;
    levels: Array<{ level: string; attempted_questions: number; accuracy_percentage: Percentage }>;
  }>;
};

type NextActionMetric = {
  topic_id?: number;
  course_id?: number;
  topic_name?: string;
  course_name?: string;
  mastery_percentage: number;
  coverage_percentage: Percentage;
  weight_percentage?: number;
  reason: string;
};

export type LearningInsightsData = {
  mastery?: {
    strongest_topics?: TopicMetric[];
    weakest_topics?: TopicMetric[];
    mastered_topics?: TopicMetric[];
    near_mastery_topics?: TopicMetric[];
    hidden_weak_subtopics?: TopicMetric[];
  };
  coverage?: {
    question_bank?: {
      coverage_percentage: Percentage;
      attempted_questions: number;
      available_questions: number;
    };
    by_course?: CoverageMetric[];
    by_chapter?: CoverageMetric[];
    untouched_subtopics?: Array<{ id: number; name: string; available_questions: number }>;
  };
  bloom?: {
    by_level?: BloomLevelMetric[];
    unclassified_questions?: number;
    by_course?: CourseBloomMetric[];
    strongest_level?: BloomLevelMetric | null;
    weakest_level?: BloomLevelMetric | null;
    next_level_to_practice?: string | null;
    memorizer_pattern?: boolean;
  };
  difficulty?: {
    by_level?: DifficultyLevelMetric[];
    unclassified_questions?: number;
    comfort_level?: string | null;
    recommended_next_difficulty?: string | null;
    empirical_student_accuracy?: {
      status: string;
      questions_with_sufficient_data: number;
      by_level: EmpiricalDifficultyMetric[];
    };
  };
  mistakes?: {
    fixed_mistake_questions?: number;
    repeated_miss_questions?: number;
    not_retried_questions?: number;
    forgotten_questions?: number;
    mistake_hotspots?: Array<{ topic_id: number; topic_name: string; wrong_answer_events: number }>;
  };
  progress?: {
    monthly_accuracy?: Array<{ period_start: string; accuracy_percentage: Percentage; distinct_questions: number }>;
    weekly_accuracy?: Array<{ period_start: string; accuracy_percentage: Percentage; distinct_questions: number }>;
    questions_per_week?: Array<{ week_start: string; answer_events: number }>;
    since_first_attempt_change_percentage_points?: Percentage;
    not_revised_in_14_days_questions?: number;
    most_improved_topics?: Array<{ topic_id: number; topic_name: string; change_percentage_points: number }>;
    declining_topics?: Array<{ topic_id: number; topic_name: string; change_percentage_points: number }>;
  };
  readiness?: {
    status: string;
    reason?: string;
    readiness_percentage?: Percentage;
    coverage?: { coverage_percentage: Percentage; attempted_questions: number; available_questions: number };
    course_breakdown?: Array<{
      course_id: number;
      course_name: string;
      attempted_questions: number;
      available_questions: number;
      weight_percentage: number;
      mastery_percentage: Percentage;
      coverage_percentage: Percentage;
    }>;
  };
  study_plan?: {
    status: string;
    completion_percentage?: Percentage;
    completed_tasks?: number;
    total_tasks?: number;
    overdue_tasks?: number;
    daily_target_tasks?: number | null;
    estimated_finish_date?: string | null;
    peer_plan_pace?: {
      status: string;
      difference_percentage_points?: number;
      cohort_size?: number;
    };
    last_week_plan?: PlanTaskMetric[];
    plan_reorder?: PlanTaskMetric[];
  };
  time?: {
    timed_answer_events?: number;
    average_seconds_per_question?: number | null;
    estimated_exam_duration_seconds?: number | null;
    typical_exam_question_count?: number | null;
    timing_coverage_percentage?: number;
    slow_but_correct_count?: number | null;
    fast_but_wrong_count?: number | null;
    likely_guess_heuristic_count?: number | null;
    likely_guess_threshold_seconds?: number;
    time_by_course?: Array<{ course_id: number; course_name: string; time_share_percentage: Percentage; seconds: number }>;
  };
  habits?: {
    current_streak_days?: number;
    active_days_last_7_days?: number;
  };
  data_quality?: {
    distinct_questions_attempted?: number;
    timing_coverage_percentage?: number;
  };
  comparisons?: {
    overall_percentile?: { value?: number | null; cohort_size?: number; reason?: string };
    department_average?: { accuracy_percentage?: Percentage; student_accuracy?: number; cohort_size?: number; reason?: string };
    university_average?: { accuracy_percentage?: Percentage; student_accuracy?: number; cohort_size?: number; reason?: string };
    hard_for_everyone?: { status: string; question_count: number };
  };
  revision?: { topics?: RevisionTopicMetric[] };
  mock_exams?: { status: string; attempts_count: number; attempts: MockAttemptMetric[] };
  next_actions?: NextActionMetric[];
};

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
  data: LearningInsightsData | null;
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

  const mastery = {
    strongest_topics: data.mastery?.strongest_topics ?? [],
    weakest_topics: data.mastery?.weakest_topics ?? [],
    mastered_topics: data.mastery?.mastered_topics ?? [],
    near_mastery_topics: data.mastery?.near_mastery_topics ?? [],
    hidden_weak_subtopics: data.mastery?.hidden_weak_subtopics ?? [],
  };
  const coverage = {
    question_bank: data.coverage?.question_bank,
    by_course: data.coverage?.by_course ?? [],
    by_chapter: data.coverage?.by_chapter ?? [],
    untouched_subtopics: data.coverage?.untouched_subtopics ?? [],
  };
  const bloom = {
    by_level: data.bloom?.by_level ?? [],
    unclassified_questions: data.bloom?.unclassified_questions ?? 0,
    by_course: data.bloom?.by_course ?? [],
    strongest_level: data.bloom?.strongest_level,
    weakest_level: data.bloom?.weakest_level,
    next_level_to_practice: data.bloom?.next_level_to_practice,
    memorizer_pattern: data.bloom?.memorizer_pattern,
  };
  const difficulty = {
    by_level: data.difficulty?.by_level ?? [],
    unclassified_questions: data.difficulty?.unclassified_questions ?? 0,
    comfort_level: data.difficulty?.comfort_level,
    recommended_next_difficulty: data.difficulty?.recommended_next_difficulty,
    empirical_student_accuracy: data.difficulty?.empirical_student_accuracy,
  };
  const mistakes = {
    fixed_mistake_questions: data.mistakes?.fixed_mistake_questions ?? 0,
    repeated_miss_questions: data.mistakes?.repeated_miss_questions ?? 0,
    not_retried_questions: data.mistakes?.not_retried_questions ?? 0,
    forgotten_questions: data.mistakes?.forgotten_questions ?? 0,
    mistake_hotspots: data.mistakes?.mistake_hotspots ?? [],
  };
  const progress = {
    monthly_accuracy: data.progress?.monthly_accuracy ?? [],
    weekly_accuracy: data.progress?.weekly_accuracy ?? [],
    questions_per_week: data.progress?.questions_per_week ?? [],
    since_first_attempt_change_percentage_points: data.progress?.since_first_attempt_change_percentage_points,
    not_revised_in_14_days_questions: data.progress?.not_revised_in_14_days_questions ?? 0,
    most_improved_topics: data.progress?.most_improved_topics ?? [],
    declining_topics: data.progress?.declining_topics ?? [],
  };
  const plan = {
    ...data.study_plan,
    status: data.study_plan?.status ?? 'no_active_plan',
    plan_reorder: data.study_plan?.plan_reorder ?? [],
    last_week_plan: data.study_plan?.last_week_plan ?? [],
  };
  const time = {
    ...data.time,
    time_by_course: data.time?.time_by_course ?? [],
  };
  const quality = data.data_quality ?? {};
  const revisionTopics = data.revision?.topics ?? [];
  const mockAttempts = data.mock_exams?.attempts ?? [];
  const strongest = mastery.strongest_topics;
  const weakest = mastery.weakest_topics;
  const hidden = mastery.hidden_weak_subtopics;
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
              {weakest.map((topic: TopicMetric) => (
                <li key={topic.id} className={`${LEDGER_ROW} px-4 py-3.5 sm:px-5`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-ink">{topic.name}</span>
                    <span className={`font-display text-lg font-bold tabular-nums ${accuracyText(topic.accuracy_percentage ?? 0)}`}>{pct(topic.accuracy_percentage)}</span>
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
              {strongest.map((topic: TopicMetric) => (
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
            {(coverage.by_course ?? []).map((course: CoverageMetric) => (
              <li key={course.id} className={`${LEDGER_ROW} grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_12rem_6rem] sm:items-center sm:px-5`}>
                <span className="font-semibold text-ink">{course.name}</span>
                <div><ProgressBar value={course.coverage_percentage ?? 0} /><p className="mt-1 text-xs text-ink-soft">{course.attempted_questions}/{course.available_questions} practised</p></div>
                <span className="text-sm font-semibold tabular-nums text-ink sm:text-right">{pct(course.coverage_percentage)}</span>
              </li>
            ))}
          </ul>
        ) : <EmptyNote>No course-level coverage is available yet.</EmptyNote>}
      </section>

      {(mastery.mastered_topics ?? []).length > 0 || (mastery.near_mastery_topics ?? []).length > 0 ? (
        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <PanelHeading title="Mastered topics" hint="80%+ with at least 10 questions" />
            {(mastery.mastered_topics ?? []).length ? (
              <ul className={LEDGER}>
                {mastery.mastered_topics.map((topic: TopicMetric) => <li key={topic.id} className={`${LEDGER_ROW} flex justify-between gap-3 px-4 py-3.5`}><span className="font-semibold text-ink">{topic.name}</span><span className="font-bold tabular-nums text-emerald-700">{pct(topic.accuracy_percentage)}</span></li>)}
              </ul>
            ) : <EmptyNote>No topics have reached the mastery threshold yet.</EmptyNote>}
          </div>
          <div>
            <PanelHeading title="Near mastery" hint="70–79% with at least 10 questions" />
            {(mastery.near_mastery_topics ?? []).length ? (
              <ul className={LEDGER}>
                {mastery.near_mastery_topics.map((topic: TopicMetric) => <li key={topic.id} className={`${LEDGER_ROW} flex justify-between gap-3 px-4 py-3.5`}><span className="font-semibold text-ink">{topic.name}</span><span className="font-bold tabular-nums text-ink">{pct(topic.accuracy_percentage)}</span></li>)}
              </ul>
            ) : <EmptyNote>No topics are currently in the near-mastery range.</EmptyNote>}
          </div>
        </section>
      ) : null}

      <section>
        <PanelHeading title="Chapter coverage" />
        {(coverage.by_chapter ?? []).length ? (
          <ul className={LEDGER}>
            {coverage.by_chapter.map((chapter: CoverageMetric) => (
              <li key={chapter.id} className={`${LEDGER_ROW} grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_12rem_6rem] sm:items-center sm:px-5`}>
                <span className="font-semibold text-ink">{chapter.name}</span>
                <div><ProgressBar value={chapter.coverage_percentage ?? 0} /><p className="mt-1 text-xs text-ink-soft">{chapter.attempted_questions}/{chapter.available_questions} practised</p></div>
                <span className="text-sm font-semibold tabular-nums text-ink sm:text-right">{pct(chapter.coverage_percentage)}</span>
              </li>
            ))}
          </ul>
        ) : <EmptyNote>No chapter coverage is available yet.</EmptyNote>}
      </section>

      {(coverage.untouched_subtopics ?? []).length > 0 && (
        <section>
          <PanelHeading title="Subtopics you have not practised" />
          <ul className={LEDGER}>
            {coverage.untouched_subtopics.slice(0, 10).map((item: { id: number; name: string; available_questions: number }) => <li key={item.id} className={`${LEDGER_ROW} flex justify-between gap-3 px-4 py-3.5`}><span className="font-semibold text-ink">{item.name}</span><span className="text-xs text-ink-soft">{item.available_questions} questions available</span></li>)}
          </ul>
        </section>
      )}

      {hidden.length > 0 && (
        <section>
          <PanelHeading title="Hidden gaps inside stronger topics" />
          <ul className={LEDGER}>
            {hidden.map((item: TopicMetric) => (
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
          {bloom.strongest_level && (
            <Figure label="Strongest Bloom level" value={bloom.strongest_level.level} detail={`${pct(bloom.strongest_level.accuracy_percentage)} correct · ${bloom.strongest_level.attempted_questions} distinct questions`} />
          )}
          {(bloom.by_level ?? []).length ? (
            <ul className={LEDGER}>
              {bloom.by_level.map((level: BloomLevelMetric) => (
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
          <p className="mt-2 text-xs text-ink-soft">{bloom.unclassified_questions} graded questions have no recognized Bloom label.</p>
          {bloom.next_level_to_practice && <p className="mt-3 text-sm text-ink-soft">Next thinking level to practise: <span className="font-semibold capitalize text-ink">{bloom.next_level_to_practice}</span>.</p>}
          {bloom.memorizer_pattern && <p className="mt-3 text-sm text-amber-800">Your current pattern suggests Remember is stronger than Analyze. Practise explaining and analysing, not only recalling.</p>}
          {(bloom.by_course ?? []).length > 0 && (
            <div className="mt-6">
              <PanelHeading title="Bloom levels by course" />
              <ul className={LEDGER}>
                {bloom.by_course.map((course: CourseBloomMetric) => (
                  <li key={course.course_id} className={`${LEDGER_ROW} px-4 py-3.5 sm:px-5`}>
                    <p className="font-semibold text-ink">{course.course_name}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {course.levels.map((level: BloomLevelMetric) => (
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
              {difficulty.by_level.map((level: DifficultyLevelMetric) => (
                <li key={level.level} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                  <div><p className="font-semibold capitalize text-ink">{level.level}</p><p className="text-xs text-ink-soft">{level.attempted_questions} distinct questions · {level.sample_status.replace('_', ' ')}</p></div>
                  <span className="font-display text-lg font-bold tabular-nums text-ink">{pct(level.accuracy_percentage)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyNote>Difficulty insights need tagged questions and graded answers.</EmptyNote>}
          <p className="mt-2 text-xs text-ink-soft">{difficulty.unclassified_questions} graded questions have no recognized difficulty label.</p>
          <p className="mt-3 text-sm text-ink-soft">Comfort level: <span className="font-semibold capitalize text-ink">{difficulty.comfort_level ?? 'Not enough data'}</span>. Suggested next level: <span className="font-semibold capitalize text-ink">{difficulty.recommended_next_difficulty ?? 'Not enough data'}</span>.</p>
          <div className="mt-5">
            <PanelHeading title="Empirical difficulty from student results" hint="First graded exam attempt per student; at least 30 students per question" />
            {difficulty.empirical_student_accuracy?.status === 'available' ? (
              <>
                <p className="mb-3 text-xs text-ink-soft">{difficulty.empirical_student_accuracy.questions_with_sufficient_data} questions have enough student results.</p>
                <ul className={LEDGER}>
                  {difficulty.empirical_student_accuracy.by_level.map((level: EmpiricalDifficultyMetric) => (
                    <li key={level.level} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3`}>
                      <span className="font-semibold capitalize text-ink">{level.level}</span>
                      <span className="text-sm text-ink-soft">{level.questions} questions · {pct(level.average_correct_rate)} average correct</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <EmptyNote>Empirical difficulty will appear when at least 30 students have answered the same questions.</EmptyNote>
            )}
          </div>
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
              {(data.readiness?.course_breakdown ?? []).map((course: { course_id: number; course_name: string; attempted_questions: number; available_questions: number; weight_percentage: number; mastery_percentage: Percentage; coverage_percentage: Percentage }) => (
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
            {mistakes.mistake_hotspots.map((topic: { topic_id: number; topic_name: string; wrong_answer_events: number }) => (
              <li key={topic.topic_id} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                <span className="font-semibold text-ink">{topic.topic_name}</span>
                <span className="text-sm text-ink-soft">{topic.wrong_answer_events} wrong answer events</span>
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
        {data.comparisons?.hard_for_everyone?.status === 'available' && data.comparisons.hard_for_everyone.question_count > 0 && (
          <div className="mt-5 border border-line bg-white p-4 sm:p-5">
            <PanelHeading title="Questions many students find difficult" hint="At least 20 students per question; below 40% correct" />
            <p className="text-sm text-ink-soft"><strong className="text-ink">{data.comparisons.hard_for_everyone.question_count}</strong> questions in the published question bank for your current insights scope meet this cohort threshold. This is a cohort signal, not proof that a question is unfair.</p>
          </div>
        )}
      </section>

      <section>
        <PanelHeading title="Answer timing patterns" hint="Requires at least 10 timed answers for behavioural flags" />
        <p className="mb-3 text-xs text-ink-soft">Sample size: {time.timed_answer_events ?? 0} timed answers.</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Figure label="Slow but correct" value={time.slow_but_correct_count ?? '—'} detail="Correct answers slower than your median" />
          <Figure label="Fast but wrong" value={time.fast_but_wrong_count ?? '—'} detail="Wrong answers faster than your median" />
          <Figure label="Very fast answers" value={time.likely_guess_heuristic_count ?? '—'} detail={`At or below ${time.likely_guess_threshold_seconds ?? 3} seconds; a heuristic, not proof of guessing`} />
        </div>
        {(time.time_by_course ?? []).length > 0 && (
          <ul className={`${LEDGER} mt-4`}>
            {time.time_by_course.map((course: { course_id: number; course_name: string; time_share_percentage: Percentage; seconds: number }) => <li key={course.course_id} className={`${LEDGER_ROW} flex justify-between gap-3 px-4 py-3.5`}><span className="font-semibold text-ink">{course.course_name}</span><span className="text-sm tabular-nums text-ink">{pct(course.time_share_percentage)} · {formatTime(course.seconds)}</span></li>)}
          </ul>
        )}
      </section>

      <section>
        <PanelHeading title="Suggested revision dates" hint="The interval grows after consecutive correct answers" />
        {(data.revision?.topics ?? []).length ? (
          <>
            <ul className={LEDGER}>
              {revisionTopics.slice(0, 8).map((topic: RevisionTopicMetric) => (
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

      <section>
        <PanelHeading title="Monthly progress" hint="Accuracy by month, based on distinct questions in each month" />
        {(progress.monthly_accuracy ?? []).length ? (
          <ul className={LEDGER}>
            {progress.monthly_accuracy.slice(-6).map((month: { period_start: string; accuracy_percentage: Percentage; distinct_questions: number }) => (
              <li key={month.period_start} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                <span className="text-sm text-ink-soft">{month.period_start}</span>
                <span className="font-semibold tabular-nums text-ink">{pct(month.accuracy_percentage)} · {month.distinct_questions} questions</span>
              </li>
            ))}
          </ul>
        ) : <EmptyNote>Monthly trends appear after you practise.</EmptyNote>}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Figure label="Change since first attempt" value={progress.since_first_attempt_change_percentage_points == null ? '—' : `${progress.since_first_attempt_change_percentage_points > 0 ? '+' : ''}${progress.since_first_attempt_change_percentage_points} pp`} detail="Latest accuracy minus first-attempt accuracy" />
          <Figure label="Questions not revised in 14 days" value={progress.not_revised_in_14_days_questions ?? 0} />
        </div>
      </section>

      {(progress.most_improved_topics ?? []).length > 0 || (progress.declining_topics ?? []).length > 0 ? (
        <section className="grid gap-8 lg:grid-cols-2">
          <div><PanelHeading title="Most improved topics" />{(progress.most_improved_topics ?? []).length ? <ul className={LEDGER}>{progress.most_improved_topics.map((topic: { topic_id: number; topic_name: string; change_percentage_points: number }) => <li key={topic.topic_id} className={`${LEDGER_ROW} flex justify-between gap-3 px-4 py-3.5`}><span className="font-semibold text-ink">{topic.topic_name}</span><span className="font-semibold text-emerald-700">+{topic.change_percentage_points} pp</span></li>)}</ul> : <EmptyNote>No reliable topic improvements yet.</EmptyNote>}</div>
          <div><PanelHeading title="Topics losing ground" />{(progress.declining_topics ?? []).length ? <ul className={LEDGER}>{progress.declining_topics.map((topic: { topic_id: number; topic_name: string; change_percentage_points: number }) => <li key={topic.topic_id} className={`${LEDGER_ROW} flex justify-between gap-3 px-4 py-3.5`}><span className="font-semibold text-ink">{topic.topic_name}</span><span className="font-semibold text-rose-700">{topic.change_percentage_points} pp</span></li>)}</ul> : <EmptyNote>No reliable declines detected.</EmptyNote>}</div>
        </section>
      ) : null}

      <section>
        <PanelHeading title="Mock test breakdown" hint="Completed test-mode attempts from non-real-exam categories" />
        {mockAttempts.length ? (
          <ul className={LEDGER}>
            {mockAttempts.map((attempt: MockAttemptMetric) => (
              <li key={attempt.attempt_id} className={`${LEDGER_ROW} px-4 py-4 sm:px-5`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-semibold text-ink">{attempt.exam_title}</p><p className="text-xs text-ink-soft">{attempt.completed_date ?? 'Completion date unavailable'} · {attempt.attempted_questions}/{attempt.total_questions ?? attempt.attempted_questions} questions graded</p></div>
                  <span className="font-display text-lg font-bold tabular-nums text-ink">{pct(attempt.accuracy_percentage)}</span>
                </div>
                {attempt.by_course.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">By course</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {attempt.by_course.map((course) => (
                        <div key={course.course_id} className="flex items-center justify-between gap-2 text-sm">
                          <span className="text-ink">{course.course_name} <span className="text-xs text-ink-soft">({course.attempted_questions})</span></span>
                          <strong className="tabular-nums text-ink">{pct(course.accuracy_percentage)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {attempt.by_course_and_bloom.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Bloom levels by course</p>
                    <div className="mt-2 space-y-2">
                      {attempt.by_course_and_bloom.map((course) => (
                        <div key={course.course_id}>
                          <p className="text-sm font-medium text-ink">{course.course_name}</p>
                          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                            {course.levels.map((level) => <span key={level.level} className="text-xs capitalize text-ink-soft">{level.level}: <strong className="text-ink">{pct(level.accuracy_percentage)}</strong> ({level.attempted_questions})</span>)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : <EmptyNote>No completed mock tests are available yet. Complete a timed test-mode mock to see course and Bloom breakdowns.</EmptyNote>}
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <PanelHeading title="Progress over time" />
          {(progress.weekly_accuracy ?? []).length ? (
            <ul className={LEDGER}>
              {progress.weekly_accuracy.slice(-8).map((week: { period_start: string; accuracy_percentage: Percentage; distinct_questions: number }) => (
                <li key={week.period_start} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                  <span className="text-sm text-ink-soft">{week.period_start}</span>
                  <span className="font-semibold tabular-nums text-ink">{pct(week.accuracy_percentage)} · {week.distinct_questions} questions</span>
                </li>
              ))}
            </ul>
          ) : <EmptyNote>Weekly trends appear after you practise.</EmptyNote>}
          {(progress.questions_per_week ?? []).length > 0 && (
            <div className="mt-5">
              <PanelHeading title="Practice answers per week" />
              <ul className={LEDGER}>
                {progress.questions_per_week.slice(-8).map((week: { week_start: string; answer_events: number }) => (
                  <li key={week.week_start} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3`}>
                    <span className="text-sm text-ink-soft">{week.week_start}</span>
                    <strong className="tabular-nums text-ink">{week.answer_events} graded answers</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div>
          <PanelHeading title="Study plan progress" />
          {plan.status === 'active' ? (
            <div className="border border-line bg-white p-5">
              <div className="flex items-center justify-between gap-3"><span className="font-semibold text-ink">Plan completion</span><span className="font-bold tabular-nums text-ink">{pct(plan.completion_percentage)}</span></div>
              <div className="mt-2"><ProgressBar value={plan.completion_percentage ?? 0} /></div>
              <p className="mt-2 text-sm text-ink-soft">{plan.completed_tasks} of {plan.total_tasks} tasks complete · {plan.overdue_tasks} overdue</p>
              <p className="mt-3 text-sm text-ink-soft">Daily target: <span className="font-semibold text-ink">{plan.daily_target_tasks ?? '—'} tasks</span>. Finish estimate: <span className="font-semibold text-ink">{plan.estimated_finish_date ?? 'Not enough recent activity'}</span>.</p>
              {plan.peer_plan_pace?.status === 'available' ? (
                <p className="mt-3 text-sm text-ink-soft">Department plan pace: <strong className="text-ink">{(plan.peer_plan_pace.difference_percentage_points ?? 0) > 0 ? '+' : ''}{plan.peer_plan_pace.difference_percentage_points ?? 0} percentage points</strong> vs the average of {plan.peer_plan_pace.cohort_size ?? 20} students with active plans.</p>
              ) : null}
            </div>
          ) : <EmptyNote>Create or activate a study plan to see your schedule progress here.</EmptyNote>}
        </div>
      </section>

      {plan.status === 'active' && (plan.plan_reorder ?? []).length > 0 && (
        <section>
          <PanelHeading title="Your next 7 study tasks" hint="Overdue and higher-gap tasks appear first" />
          <ol className={LEDGER}>
            {plan.last_week_plan.map((task: PlanTaskMetric, index: number) => (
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
            {nextActions.map((action: NextActionMetric, index: number) => (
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
