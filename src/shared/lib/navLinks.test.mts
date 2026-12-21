import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PREMIUM_PRIMARY_LINKS,
  PREMIUM_STUDY_LINKS,
  PUBLIC_PRIMARY_LINKS,
  avatarInitial,
  firstName,
  isNavLinkActive,
} from "./navLinks.ts";

test("Premium navigation keeps the public universities directory available", () => {
  assert.ok(PREMIUM_PRIMARY_LINKS.some((link) => link.path === "/student/universities"));
});

test("Premium navigation exposes the available study tools as independent links", () => {
  assert.deepEqual(
    PREMIUM_STUDY_LINKS.map((link) => link.path),
    ["/student/study-plan", "/student/blueprint", "/student/performance"],
  );
  assert.equal(PREMIUM_STUDY_LINKS.some((link) => link.path === "/short-notes"), false);
});

test("Premium navigation does not include the removed My Learning route", () => {
  assert.equal(PREMIUM_STUDY_LINKS.some((link) => link.path === "/student/learning"), false);
});

test("Premium bar shows few enough links to fit one row", () => {
  assert.ok(PREMIUM_PRIMARY_LINKS.length <= 5);
});

test("public links are unchanged", () => {
  assert.deepEqual(
    PUBLIC_PRIMARY_LINKS.map((l) => l.path),
    ["/", "/blueprint", "/exams/exit-exam", "/exams/gat", "/student/universities", "/quiz-hub"],
  );
});

test("a link is active on its page and on pages under it", () => {
  assert.equal(isNavLinkActive("/exams/exit-exam", "/exams/exit-exam"), true);
  assert.equal(isNavLinkActive("/exams/exit-exam/nursing", "/exams/exit-exam"), true);
  assert.equal(isNavLinkActive("/exams/exit-exam/", "/exams/exit-exam"), true);
  assert.equal(isNavLinkActive("/exams/exit-examx", "/exams/exit-exam"), false);
  assert.equal(isNavLinkActive("/exams/gat", "/exams/exit-exam"), false);
});

test("Home is active only on the home page", () => {
  assert.equal(isNavLinkActive("/", "/"), true);
  assert.equal(isNavLinkActive("/quizzes", "/"), false);
  assert.equal(isNavLinkActive(null, "/"), false);
});

test("profile button shows the first name and an initial", () => {
  assert.equal(firstName("Adugna Regesa"), "Adugna");
  assert.equal(firstName("  Kebede  "), "Kebede");
  assert.equal(firstName(undefined), "");
  assert.equal(avatarInitial("adugna"), "A");
  assert.equal(avatarInitial(""), "U");
});
