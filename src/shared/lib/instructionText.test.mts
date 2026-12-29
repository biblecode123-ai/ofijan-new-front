import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanInstructionForDisplay,
  cleanInstructionList,
  dedupeInstructionContent,
  hasRepeatedInstructionText,
} from "./instructionText.ts";

test("keeps one copy when an instruction sentence is repeated many times", () => {
  const line = "Total time allowed: 90 minutes.";
  const messy = Array.from({ length: 11 }, () => line).join("\n");
  assert.equal(dedupeInstructionContent(messy), line);
});

test("removes duplicate instruction rows and repeated sentences in them", () => {
  assert.deepEqual(
    cleanInstructionList([
      "Read carefully. Read carefully.",
      { content: "Read carefully." },
      "Select the best answer.",
    ]),
    ["Read carefully.", "Select the best answer."],
  );
});

test("detects repeated sentences but leaves normal text alone", () => {
  assert.equal(hasRepeatedInstructionText("Read carefully. Select the best answer."), false);
  assert.equal(hasRepeatedInstructionText("Read carefully. Read carefully."), true);
});

test("returns one sentence per line for display", () => {
  assert.equal(
    cleanInstructionForDisplay("Read carefully. Read carefully. Select the best answer."),
    "Read carefully.<br/>Select the best answer.",
  );
});
