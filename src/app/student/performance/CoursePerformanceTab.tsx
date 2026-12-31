"use client";

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, BookOpen, Target, CheckCircle2, XCircle } from 'lucide-react';
import {
  LEDGER, LEDGER_ROW, PanelHeading, EmptyNote, ProgressBar, MasteryTag,
  accuracyText, formatCount, formatTime,
} from './performanceParts';

interface CourseStats {
  total: number;
  correct: number;
  accuracy: number;
  mastery: string;
  avg_time_seconds?: number;
}
interface TopicStats {
  course: string;
  topic: string;
  total: number;
  correct: number;
  accuracy: number;
  mastery: string;
}
interface Props {
  courses: Array<[string, CourseStats]>;
  topics: TopicStats[];
}

const courseKey = (value: string) => value.trim().toLocaleLowerCase();

export default function CoursePerformanceTab({ courses, topics }: Props) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const topicsByCourse = useMemo(() => {
    const grouped = new Map<string, TopicStats[]>();
    topics.forEach((topic) => {
      const key = courseKey(topic.course);
      grouped.set(key, [...(grouped.get(key) || []), topic]);
    });
    grouped.forEach((items) => items.sort((a, b) => a.accuracy - b.accuracy));
    return grouped;
  }, [topics]);

  const toggle = (course: string) => {
    setExpanded((current) => current.includes(course)
      ? current.filter((item) => item !== course)
      : [...current, course]);
  };

  if (!courses.length) {
    return <EmptyNote>No course results yet. Take a practice exam to see how each course is going.</EmptyNote>;
  }

  return (
    <div>
      <PanelHeading title="Performance by course" hint="Select a course to explore its topics" />
      <ul className={LEDGER} data-testid="course-list">
        {courses.map(([course, stats]) => {
          const isOpen = expanded.includes(course);
          const courseTopics = topicsByCourse.get(courseKey(course)) || [];
          const incorrect = Math.max(0, stats.total - stats.correct);
          return (
            <li key={course} className={LEDGER_ROW}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`course-topics-${courseKey(course).replace(/[^a-z0-9]+/g, '-')}`}
                onClick={() => toggle(course)}
                className="grid w-full gap-3 px-4 py-4 text-left transition-colors hover:bg-mist/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:grid-cols-[minmax(0,1fr)_14rem_7rem_auto] sm:items-center sm:gap-6 sm:px-6"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 shrink-0 text-ink-soft" aria-hidden="true">
                    {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <span className="block font-semibold text-ink">{course}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <MasteryTag mastery={stats.mastery} />
                      <span className="text-xs text-ink-soft">{courseTopics.length} {courseTopics.length === 1 ? 'topic' : 'topics'} with results</span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-7 sm:pl-0">
                  <ProgressBar value={stats.accuracy} />
                  <span className={`font-display w-12 shrink-0 text-right text-lg font-bold tabular-nums ${accuracyText(stats.accuracy)}`}>{stats.accuracy}%</span>
                </div>
                <div className="pl-7 text-sm text-ink-soft sm:pl-0 sm:text-right">
                  <span className="font-semibold tabular-nums text-ink">{formatCount(stats.correct)}</span> / {formatCount(stats.total)} correct
                  {typeof stats.avg_time_seconds === 'number' && (
                    <span className="block text-xs">{formatTime(Math.round(stats.avg_time_seconds))} per question</span>
                  )}
                </div>
                <span className="hidden text-xs font-semibold text-primary sm:block">{isOpen ? 'Hide topics' : 'View topics'}</span>
              </button>

              {isOpen && (
                <div
                  id={`course-topics-${courseKey(course).replace(/[^a-z0-9]+/g, '-')}`}
                  className="border-t border-line bg-mist/40 px-4 py-4 sm:px-6 sm:py-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <Target className="h-4 w-4 text-primary" aria-hidden="true" />
                      Topic performance
                    </h4>
                    <span className="text-xs text-ink-soft">Weakest topics first</span>
                  </div>
                  {courseTopics.length ? (
                    <ul className="divide-y divide-line border-y border-line bg-white">
                      {courseTopics.map((topic, index) => (
                        <li key={`${topic.topic}-${index}`} className="grid gap-2 px-3 py-3 sm:grid-cols-[minmax(0,1fr)_12rem_8rem] sm:items-center sm:gap-5 sm:px-4">
                          <div className="min-w-0">
                            <p className="font-medium text-ink">{topic.topic}</p>
                            <MasteryTag mastery={topic.mastery} className="mt-1" />
                          </div>
                          <div className="flex items-center gap-3">
                            <ProgressBar value={topic.accuracy} />
                            <span className={`w-12 shrink-0 text-right text-sm font-bold tabular-nums ${accuracyText(topic.accuracy)}`}>{topic.accuracy}%</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-ink-soft sm:justify-end">
                            <span className="inline-flex items-center gap-1" title="Correct answers"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />{formatCount(topic.correct)}</span>
                            <span className="inline-flex items-center gap-1" title="Incorrect answers"><XCircle className="h-3.5 w-3.5 text-rose-600" />{formatCount(Math.max(0, topic.total - topic.correct))}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="border border-dashed border-line bg-white px-4 py-5 text-sm text-ink-soft">
                      Course-level results are available, but topic-level results have not been returned for this course yet.
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-ink-soft">
        Topic details are shown only where Ofijan has recorded topic-level results. Course totals may include questions that are not mapped to a topic.
      </p>
    </div>
  );
}
