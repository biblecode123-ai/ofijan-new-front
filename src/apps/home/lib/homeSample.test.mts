import { test } from "node:test";
import assert from "node:assert/strict";
import { pickHomeQuestion } from "./homeSample.ts";

const options = (texts: string[]) => texts.map((text, i) => ({ label: "ABCDE"[i], text }));
const good = { question: "When is revenue recorded?", options: options(["Now", "When earned", "Never"]) };

test("picks the first short, plain keyless question", () => {
  assert.equal(pickHomeQuestion([good]), good);
  assert.equal(pickHomeQuestion([]), null);
});

test("skips questions that need formulas, markup or a picture", () => {
  for (const question of ["Solve $x^2$", "<b>Bold</b> question", "What does the figure show?", "Find \\(a\\)", "x".repeat(201)]) {
    assert.equal(pickHomeQuestion([{ ...good, question }, good]), good, question);
  }
  assert.equal(pickHomeQuestion([{ ...good, options: options(["$a$", "b", "c"]) }]), null);
});

test("requires three to five plain-text options", () => {
  assert.equal(pickHomeQuestion([{ ...good, options: options(["a", "b"]) }]), null);
  assert.equal(pickHomeQuestion([{ ...good, options: options(["a", "b", "c", "d", "e", "f"]) }]), null);
});
