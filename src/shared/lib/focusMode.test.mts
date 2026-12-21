import { test } from "node:test";
import assert from "node:assert/strict";
import { isFocusMode, resetFocusMode, setFocusMode, subscribeFocusMode } from "./focusMode.ts";

test("focus mode stays on while any holder has it", () => {
  resetFocusMode();
  let calls = 0;
  const off = subscribeFocusMode(() => calls++);
  assert.equal(isFocusMode(), false);
  setFocusMode("quiz-hub", true);
  setFocusMode("quiz-hub", true); // no duplicate notification
  assert.equal(isFocusMode(), true);
  setFocusMode("other", true);
  setFocusMode("quiz-hub", false);
  assert.equal(isFocusMode(), true);
  setFocusMode("other", false);
  assert.equal(isFocusMode(), false);
  assert.equal(calls, 4);
  off();
  setFocusMode("quiz-hub", true);
  assert.equal(calls, 4);
  resetFocusMode();
  assert.equal(isFocusMode(), false);
});
