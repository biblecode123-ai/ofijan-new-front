import { test } from "node:test";
import assert from "node:assert/strict";
import { curriculumNamesFrom, shortNotePageSeo } from "./shortNoteSeo.ts";

test("curriculumNamesFrom reads each level's name field and wrapper", () => {
  assert.deepEqual(curriculumNamesFrom("course", { data: { data: { name: "Financial Accounting" } } }), {
    name: "Financial Accounting",
    courseName: null,
  });
  assert.deepEqual(curriculumNamesFrom("chapter", { data: { title: "Ledgers", course: { name: "Accounting" } } }), {
    name: "Ledgers",
    courseName: "Accounting",
  });
  assert.equal(curriculumNamesFrom("topic", { topic_name: " Trial  balance " })?.name, "Trial balance");
  assert.equal(curriculumNamesFrom("subtopic", { data: { name: "Errors" } })?.name, "Errors");
});

test("curriculumNamesFrom returns null without a name", () => {
  assert.equal(curriculumNamesFrom("course", null), null);
  assert.equal(curriculumNamesFrom("course", { data: { name: "" } }), null);
  assert.equal(curriculumNamesFrom("topic", { data: { title: "only title" } }), null);
});

test("shortNotePageSeo builds titles from names and falls back without them", () => {
  assert.equal(shortNotePageSeo("course", { name: "Accounting", courseName: null }).title, "Accounting Short Notes");
  assert.equal(
    shortNotePageSeo("chapter", { name: "Ledgers", courseName: "Accounting" }).title,
    "Ledgers - Accounting Short Notes",
  );
  assert.equal(shortNotePageSeo("subtopic", { name: "Errors", courseName: null }).title, "Errors Short Note");
  assert.equal(shortNotePageSeo("topic", null).title, "Topic Short Notes by Subtopic");
});

test("all short-note route metadata is noindex until the feature is published", () => {
  for (const level of ["course", "chapter", "topic", "subtopic"] as const) {
    assert.equal(shortNotePageSeo(level, { name: "Sample", courseName: null }).noIndex, true);
    assert.equal(shortNotePageSeo(level, null).noIndex, true);
  }
});
