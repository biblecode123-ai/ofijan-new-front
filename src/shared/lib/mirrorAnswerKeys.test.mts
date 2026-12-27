import test from "node:test";
import assert from "node:assert/strict";
import { fetchMirrorAnswerKeys, fetchMirrorQuestionData } from "./mirrorAnswerKeys.ts";

test("legacy answer-key mirror helpers fail closed without making a network request", async () => {
  assert.equal((await fetchMirrorAnswerKeys(123)).size, 0);
  assert.equal((await fetchMirrorQuestionData(123)).size, 0);
});
