import { test } from "node:test";
import assert from "node:assert/strict";
import { findWeakTopicForTarget } from "./adaptiveRevision.ts";

const weakTopics = [
  { topic_id: 17, topic_name: "Database Normalization", accuracy: 52.5, questions_attempted: 8 },
  { topic_id: 29, topic_name: "Network Security", accuracy: 61, questions_attempted: 5 },
];

test("matches a topic target by its exact curriculum topic id", () => {
  assert.equal(
    findWeakTopicForTarget({ topic_id: 17 }, weakTopics)?.topic_name,
    "Database Normalization",
  );
});

test("matches a subtopic target through its parent topic id", () => {
  assert.equal(
    findWeakTopicForTarget({ subTopic: { topic_id: "29" } }, weakTopics)?.topic_name,
    "Network Security",
  );
});

test("does not match a different topic or a target without topic identity", () => {
  assert.equal(findWeakTopicForTarget({ topic_id: 99 }, weakTopics), null);
  assert.equal(findWeakTopicForTarget({ subTopic: {} }, weakTopics), null);
  assert.equal(findWeakTopicForTarget(null, weakTopics), null);
});
