import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PREMIUM_PRIMARY_LINKS,
  PREMIUM_STUDY_GROUP,
  PUBLIC_PRIMARY_LINKS,
  avatarInitial,
  firstName,
  isNavGroupActive,
  isNavLinkActive,
} from "./navLinks.ts";

test("Premium navbar keeps every link it had before, plus My Learning", () => {
  const paths = [...PREMIUM_PRIMARY_LINKS, ...PREMIUM_STUDY_GROUP.links].map((l) => l.path).sort();
  assert.deepEqual(
    paths,
    [
      "/",
      "/exams/exit-exam",
      "/exams/gat",
      "/quizzes",
      "/short-notes",
      "/student/blueprint",
      "/student/learning",
      "/student/performance",
      "/student/study-plan",
    ].sort(),
  );
});

test("Premium bar shows few enough links to fit one row", () => {
  assert.ok(PREMIUM_PRIMARY_LINKS.length <= 5);
});

test("public links are unchanged", () => {
  assert.deepEqual(
    PUBLIC_PRIMARY_LINKS.map((l) => l.path),
    ["/", "/blueprint", "/exams/exit-exam", "/exams/gat", "/student/universities", "/quizzes"],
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

test("My Study is active when one of its pages is open", () => {
  assert.equal(isNavGroupActive("/student/performance", PREMIUM_STUDY_GROUP), true);
  assert.equal(isNavGroupActive("/short-notes/course/12", PREMIUM_STUDY_GROUP), true);
  assert.equal(isNavGroupActive("/quizzes", PREMIUM_STUDY_GROUP), false);
});

test("profile button shows the first name and an initial", () => {
  assert.equal(firstName("Adugna Regesa"), "Adugna");
  assert.equal(firstName("  Kebede  "), "Kebede");
  assert.equal(firstName(undefined), "");
  assert.equal(avatarInitial("adugna"), "A");
  assert.equal(avatarInitial(""), "U");
});
