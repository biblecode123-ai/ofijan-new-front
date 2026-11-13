import { test } from "node:test";
import assert from "node:assert/strict";
import { mapProgressMetrics } from "./progressMetrics.ts";

const DEFAULTS = {
  completed_topics: 120,
  total_topics: 450,
  questions_solved: 2500,
  average_accuracy: 85,
  strong_areas: ["Database Systems", "Software Engineering"],
  weak_areas: ["Operating Systems", "Networking"],
};

test("falls back to defaults when the entire payload is missing", () => {
  assert.deepEqual(mapProgressMetrics(null), DEFAULTS);
  assert.deepEqual(mapProgressMetrics(undefined), DEFAULTS);
});

test("falls back to defaults when every field is missing or null", () => {
  assert.deepEqual(mapProgressMetrics({}), DEFAULTS);
  assert.deepEqual(
    mapProgressMetrics({
      completed_topics: undefined,
      total_topics: null,
      questions_solved: null,
      average_accuracy: undefined,
      strong_areas: null,
      weak_areas: undefined,
    }),
    DEFAULTS,
  );
});

test("preserves legitimate zero values instead of masking them with fallbacks", () => {
  assert.deepEqual(
    mapProgressMetrics({
      completed_topics: 0,
      total_topics: 0,
      questions_solved: 0,
      average_accuracy: 0,
      strong_areas: [],
      weak_areas: [],
    }),
    {
      completed_topics: 0,
      total_topics: 0,
      questions_solved: 0,
      average_accuracy: 0,
      strong_areas: [],
      weak_areas: [],
    },
  );
});

test("preserves string '0' values", () => {
  const m = mapProgressMetrics({
    completed_topics: "0",
    questions_solved: "0",
    average_accuracy: "0",
  });
  assert.equal(m.completed_topics, 0);
  assert.equal(m.questions_solved, 0);
  assert.equal(m.average_accuracy, 0);
});

test("falls back to defaults for malformed numeric values", () => {
  assert.deepEqual(
    mapProgressMetrics({
      completed_topics: "abc",
      total_topics: "not-a-number",
      questions_solved: "NaN",
      average_accuracy: Infinity,
    }),
    DEFAULTS,
  );
});

test("maps empty-string fields to 0 (Number('') is 0), not the fallback", () => {
  const m = mapProgressMetrics({ completed_topics: "", average_accuracy: "" });
  assert.equal(m.completed_topics, 0);
  assert.equal(m.average_accuracy, 0);
});

test("coerces numeric strings and rounds average accuracy", () => {
  const m = mapProgressMetrics({
    completed_topics: "12",
    total_topics: 300,
    questions_solved: "3456",
    average_accuracy: "85.6",
  });
  assert.equal(m.completed_topics, 12);
  assert.equal(m.total_topics, 300);
  assert.equal(m.questions_solved, 3456);
  assert.equal(m.average_accuracy, 86);
});

test("maps a complete valid payload through unchanged", () => {
  assert.deepEqual(
    mapProgressMetrics({
      completed_topics: 45,
      total_topics: 300,
      questions_solved: 1200,
      average_accuracy: 72,
      strong_areas: ["Algorithms", "Data Structures"],
      weak_areas: ["Networking"],
    }),
    {
      completed_topics: 45,
      total_topics: 300,
      questions_solved: 1200,
      average_accuracy: 72,
      strong_areas: ["Algorithms", "Data Structures"],
      weak_areas: ["Networking"],
    },
  );
});

test("falls back to default areas when strong/weak areas are malformed", () => {
  assert.deepEqual(
    mapProgressMetrics({ strong_areas: "Database Systems", weak_areas: 42 }),
    DEFAULTS,
  );
});
