import { test } from "node:test";
import assert from "node:assert/strict";
import { shellProvidesChrome } from "./shellChrome.ts";

test("public routes get chrome from the site shell", () => {
  for (const p of ["/", "/exams/exit-exam", "/exams/department/12", "/practice/custom", "/exam/5/results", "/tutorial"]) {
    assert.equal(shellProvidesChrome(p), true, p);
  }
});

test("student routes bring their own chrome", () => {
  for (const p of ["/student", "/student/dashboard", "/student/exams/department/3"]) {
    assert.equal(shellProvidesChrome(p), false, p);
  }
});

test("missing pathname is treated as a public route", () => {
  assert.equal(shellProvidesChrome(null), true);
  assert.equal(shellProvidesChrome(undefined), true);
});

test("the league live board is full screen, the league page is not", () => {
  assert.equal(shellProvidesChrome("/leagues/3/live"), false);
  assert.equal(shellProvidesChrome("/leagues/3/live/"), false);
  assert.equal(shellProvidesChrome("/leagues/3"), true);
  assert.equal(shellProvidesChrome("/leagues"), true);
});

test("the live quiz stage and phone game are full screen; the code page is not", () => {
  assert.equal(shellProvidesChrome("/live/K7Q2XM"), false);
  assert.equal(shellProvidesChrome("/play/K7Q2XM"), false);
  assert.equal(shellProvidesChrome("/play"), true);
});
