import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeCoursePerformance, normalizeTopicPerformance, topicsForCourse } from "./performanceInsights.ts";

test("normalizes backend course rows that use name rather than course_name", () => {
  const rows = normalizeCoursePerformance({
    "Principles of Marketing": { name: "Principles of Marketing", total: 12, correct: 9, accuracy: 75 },
    "Financial Management": { name: "Financial Management", total: 10, correct: 3, accuracy: 30 },
  });
  assert.equal(rows[0].course_name, "Financial Management");
  assert.equal(rows[0].accuracy, 30);
  assert.equal(rows[1].course_name, "Principles of Marketing");
});

test("does not label courses with fewer than five recorded questions", () => {
  const rows = normalizeCoursePerformance({
    "Small sample": { name: "Small sample", total: 4, correct: 4, accuracy: 100 },
    "Reliable sample": { name: "Reliable sample", total: 5, correct: 4, accuracy: 80 },
    "Unmapped course": { name: "Unmapped course", total: 20, correct: 10, accuracy: 50 },
  });
  assert.deepEqual(rows.map((row) => row.course_name), ["Reliable sample"]);
});

test("normalizes and orders topic evidence for a course", () => {
  const topics = normalizeTopicPerformance([
    { course: "Finance", topic: "Capital budgeting", total: 10, correct: 8, accuracy: 80 },
    { course: "Finance", topic: "Financial planning", total: 8, correct: 2, accuracy: 25 },
    { course: "Marketing", topic: "Segmentation", total: 8, correct: 6, accuracy: 75 },
    { course: "Finance", topic: "One question", total: 1, correct: 0, accuracy: 0 },
  ]);
  const finance = topicsForCourse(null, "FINANCE", topics);
  assert.deepEqual(finance.map((row) => row.topic_name), ["Financial planning", "Capital budgeting"]);
  assert.equal(finance[0].total, 8);
});

test("matches topic performance by course ID when course names collide", () => {
  const topics = normalizeTopicPerformance([
    { course_id: 10, topic_id: 100, course: "Shared course", topic: "Topic A", total: 6, correct: 3, accuracy: 50 },
    { course_id: 20, topic_id: 200, course: "Shared course", topic: "Topic B", total: 6, correct: 5, accuracy: 83.3 },
  ]);

  const first = topicsForCourse(10, "Shared course", topics);
  const second = topicsForCourse(20, "Shared course", topics);

  assert.deepEqual(first.map((row) => row.topic_id), [100]);
  assert.deepEqual(second.map((row) => row.topic_id), [200]);
});
