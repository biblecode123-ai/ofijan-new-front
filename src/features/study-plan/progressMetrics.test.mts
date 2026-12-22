import { test } from "node:test";
import assert from "node:assert/strict";
import { mapProgressMetrics } from "./progressMetrics.ts";

const EMPTY_METRICS = {
  completed_topics: 0,
  total_topics: 0,
  questions_solved: 0,
  average_accuracy: 0,
  strong_areas: [] as string[],
  weak_areas: [] as string[],
};

test("returns empty measured metrics when the payload is missing", () => {
  assert.deepEqual(mapProgressMetrics(null), EMPTY_METRICS);
  assert.deepEqual(mapProgressMetrics(undefined), EMPTY_METRICS);
});

test("returns zero for absent fields rather than synthetic metrics", () => {
  assert.deepEqual(mapProgressMetrics({}), EMPTY_METRICS);
  assert.deepEqual(
    mapProgressMetrics({
      completed_topics: undefined,
      total_topics: null,
      questions_solved: null,
      average_accuracy: undefined,
      strong_areas: null,
      weak_areas: undefined,
    }),
    EMPTY_METRICS,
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

test("returns zero for malformed numeric values", () => {
  assert.deepEqual(
    mapProgressMetrics({
      completed_topics: "abc",
      total_topics: "not-a-number",
      questions_solved: "NaN",
      average_accuracy: Infinity,
    }),
    EMPTY_METRICS,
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

test("returns empty areas when strong/weak areas are malformed", () => {
  assert.deepEqual(
    mapProgressMetrics({ strong_areas: "Database Systems", weak_areas: 42 }),
    EMPTY_METRICS,
  );
});
