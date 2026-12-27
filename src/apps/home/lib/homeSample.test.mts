import { test } from "node:test";
import assert from "node:assert/strict";
import { homeExplanation, pickHomeQuestion } from "./homeSample.ts";

const options = (texts: string[], correct = 1) =>
  texts.map((text, i) => ({ label: "ABCDE"[i], text, isCorrect: i === correct }));
const good = { question: "When is revenue recorded?", options: options(["Now", "When earned", "Never"]), explanation: null };

test("picks the first short, plain question", () => {
  assert.equal(pickHomeQuestion([good]), good);
  assert.equal(pickHomeQuestion([]), null);
});

test("skips questions that need formulas, markup or a picture", () => {
  for (const question of ["Solve $x^2$", "<b>Bold</b> question", "What does the figure show?", "Find \\(a\\)", "x".repeat(201)]) {
    assert.equal(pickHomeQuestion([{ ...good, question }, good]), good, question);
  }
  assert.equal(pickHomeQuestion([{ ...good, options: options(["$a$", "b", "c"]) }]), null);
});

test("needs three to five options and exactly one right answer", () => {
  assert.equal(pickHomeQuestion([{ ...good, options: options(["a", "b"]) }]), null);
  assert.equal(pickHomeQuestion([{ ...good, options: options(["a", "b", "c"], 9) }]), null);
});

test("shows only short, plain explanations", () => {
  assert.equal(homeExplanation("Because it is earned."), "Because it is earned.");
  assert.equal(homeExplanation("<p>x</p>"), null);
  assert.equal(homeExplanation("x".repeat(400)), null);
  assert.equal(homeExplanation(null), null);
});
