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
  const finance = topicsForCourse("FINANCE", topics);
  assert.deepEqual(finance.map((row) => row.topic_name), ["Financial planning", "Capital budgeting"]);
  assert.equal(finance[0].total, 8);
});


test("preserves course and topic IDs when names are duplicated across departments", () => {
  const courses = normalizeCoursePerformance({
    "101": { course_id: 101, name: "Shared course", total: 10, correct: 8, accuracy: 80 },
    "202": { course_id: 202, name: "Shared course", total: 10, correct: 3, accuracy: 30 },
  });
  assert.equal(courses.length, 2);
  assert.deepEqual(courses.map((course) => course.course_id).sort(), [101, 202]);

  const topics = normalizeTopicPerformance([
    { course_id: 101, topic_id: 1, course: "Shared course", topic: "Introduction", total: 5, correct: 4, accuracy: 80 },
    { course_id: 202, topic_id: 2, course: "Shared course", topic: "Introduction", total: 5, correct: 1, accuracy: 20 },
  ]);
  assert.deepEqual(topicsForCourse(courses.find((course) => course.course_id === 101)!, topics).map((topic) => topic.topic_id), [1]);
  assert.deepEqual(topicsForCourse(courses.find((course) => course.course_id === 202)!, topics).map((topic) => topic.topic_id), [2]);
});
