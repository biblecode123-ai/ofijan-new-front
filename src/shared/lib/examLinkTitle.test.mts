import { test } from "node:test";
import assert from "node:assert/strict";
import { examLinkTitle } from "./examLinkTitle.ts";

test("uses the exam title and strips trailing dots", () => {
  assert.equal(examLinkTitle({ title: "Networking Model exam..." }, "Computer Science"), "Networking Model exam");
});

test("falls back to a readable label, never an empty string or URL", () => {
  assert.equal(examLinkTitle({ title: "", year: "2015" }, "Computer Science"), "Computer Science exit exam 2015");
  assert.equal(examLinkTitle({ title: "\u200B", year: null }, "Computer Science"), "Computer Science exit exam practice exam");
  assert.equal(examLinkTitle({ title: null }, undefined), "Exit exam practice exam");
});
