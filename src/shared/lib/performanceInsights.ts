/**
 * Normalize the student performance overview into reliable course/topic rows.
 * The API currently returns course names as "name" in by_course and as
 * "name" in insight rows; the UI must not assume "course_name".
 */
export type CoursePerformanceRow = {
  course_id: number | null;
  course_name: string;
  total: number;
  correct: number;
  accuracy: number;
};

export type TopicPerformanceRow = {
  course_id: number | null;
  topic_id: number | null;
  course_name: string;
  topic_name: string;
  total: number;
  correct: number;
  accuracy: number;
};

const count = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
};

const rate = (value: unknown, correct: number, total: number): number => {
  const n = Number(value);
  if (Number.isFinite(n) && value !== null && value !== undefined && value !== "") {
    return Math.max(0, Math.min(100, Number(n.toFixed(1))));
  }
  return total > 0 ? Number(((correct / total) * 100).toFixed(1)) : 0;
};

const isMappedName = (value: string): boolean =>
  Boolean(value) && !/^(unmapped|unclassified|unknown)\b/i.test(value);

export function normalizeCoursePerformance(source: unknown): CoursePerformanceRow[] {
  const entries: Array<[string, Record<string, unknown>]> = Array.isArray(source)
    ? source.map((row, index) => [String(index), (row ?? {}) as Record<string, unknown>])
    : source && typeof source === "object"
      ? Object.entries(source as Record<string, unknown>).map(([key, row]) => [key, (row ?? {}) as Record<string, unknown>])
      : [];

  return entries
    .map(([key, row]) => {
      const name = String(row.course_name ?? row.name ?? row.courseName ?? key).replace(/\s+/g, " ").trim();
      const keyId = /^\\d+$/.test(key) ? Number(key) : null;
      const rawId = row.course_id ?? keyId;
      const courseId = rawId !== null && rawId !== undefined && Number.isFinite(Number(rawId)) && Number(rawId) > 0
        ? Number(rawId)
        : null;
      const total = count(row.total ?? row.questions ?? row.answers);
      const correct = Math.min(total, count(row.correct));
      return { course_id: courseId, course_name: name, total, correct, accuracy: rate(row.accuracy, correct, total) };
    })
    .filter((row) => isMappedName(row.course_name) && row.total >= 5)
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total || a.course_name.localeCompare(b.course_name));
}

export function normalizeTopicPerformance(source: unknown, minimumQuestions = 3): TopicPerformanceRow[] {
  const rows = Array.isArray(source) ? source : [];
  return rows
    .map((raw) => {
      const row = (raw ?? {}) as Record<string, unknown>;
      const course = String(row.course_name ?? row.course ?? "").replace(/\s+/g, " ").trim();
      const topic = String(row.topic_name ?? row.topic ?? "").replace(/\s+/g, " ").trim();
      const courseIdRaw = row.course_id;
      const topicIdRaw = row.topic_id;
      const courseId = courseIdRaw !== null && courseIdRaw !== undefined && Number.isFinite(Number(courseIdRaw)) && Number(courseIdRaw) > 0 ? Number(courseIdRaw) : null;
      const topicId = topicIdRaw !== null && topicIdRaw !== undefined && Number.isFinite(Number(topicIdRaw)) && Number(topicIdRaw) > 0 ? Number(topicIdRaw) : null;
      const total = count(row.total ?? row.questions ?? row.answers);
      const correct = Math.min(total, count(row.correct));
      return { course_id: courseId, topic_id: topicId, course_name: course, topic_name: topic, total, correct, accuracy: rate(row.accuracy, correct, total) };
    })
    .filter((row) => isMappedName(row.course_name) && isMappedName(row.topic_name) && row.total >= minimumQuestions)
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total || a.topic_name.localeCompare(b.topic_name));
}

export function topicsForCourse(
  course: string | Pick<CoursePerformanceRow, "course_id" | "course_name">,
  topics: TopicPerformanceRow[],
): TopicPerformanceRow[] {
  if (typeof course !== "string" && course.course_id !== null) {
    const byId = topics.filter((topic) => topic.course_id === course.course_id);
    if (byId.length > 0) return byId;
  }
  const courseName = typeof course === "string" ? course : course.course_name;
  const key = courseName.trim().toLocaleLowerCase();
  return topics.filter((topic) => topic.course_name.trim().toLocaleLowerCase() === key);
}
