import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blueprintDescription,
  blueprintFacts,
  blueprintOutline,
  formatAcademicYear,
  isListedBlueprint,
  isPublishedBlueprint,
  pickPublishedBlueprint,
  summarizeOutline,
  type RawBlueprint,
} from "./publicBlueprint.ts";

function themed(overrides: Partial<RawBlueprint> = {}): RawBlueprint {
  return {
    id: 1,
    department_id: 9,
    academic_year_ec: "2016",
    published_date: "Sene 2016",
    compiled_by: "Exit exam committee",
    is_active: true,
    themes: [
      {
        id: 10,
        blueprint_id: 1,
        name: "Software design",
        theme_share_percentage: "40.00",
        courses: [
          {
            id: 100,
            blueprint_theme_id: 10,
            course_id: 5,
            weight_percentage: "25",
            general_objective: "Design maintainable systems.",
            course: { id: 5, code: "SE301", name: "Software Architecture" },
            itemDistribution: { id: 1, blueprint_course_id: 100, cognitive_items: 8, attitude_items: 1, psychomotor_items: 1, total_items: 10 },
            outcomes: [
              {
                id: 1,
                blueprint_course_id: 100,
                objective_statement: "Compare architectural styles",
                outcome_share_percentage: 50,
                chapter: { id: 1, name: "Architectural styles" },
                topic: { id: 2, name: "Layered style" },
              },
              {
                id: 2,
                blueprint_course_id: 100,
                objective_statement: "Compare architectural styles",
                outcome_share_percentage: 50,
                chapter: { id: 1, name: "Architectural styles" },
                topic: { id: 3, name: "Microservices" },
              },
            ],
          },
          {
            id: 101,
            blueprint_theme_id: 10,
            course_id: 6,
            weight_percentage: "0",
            course: { id: 6, name: "Software Testing" },
            outcomes: [],
          },
        ],
      },
    ],
    ...overrides,
  } as RawBlueprint;
}

test("builds an outline only from what the record states", () => {
  const outline = blueprintOutline(themed());
  assert.equal(outline.length, 1);
  assert.equal(outline[0].name, "Software design");
  assert.equal(outline[0].share, 40);
  const [arch, testing] = outline[0].courses;
  assert.equal(arch.code, "SE301");
  assert.equal(arch.courseId, 5);
  assert.equal(testing.courseId, 6);
  assert.equal(arch.weight, 25);
  assert.equal(arch.items, 10);
  assert.deepEqual(arch.chapters, [{ name: "Architectural styles", topics: ["Layered style", "Microservices"] }]);
  assert.deepEqual(arch.outcomes, ["Compare architectural styles"]);
  // A zero weight and a missing distribution are left out, not shown as numbers.
  assert.equal(testing.weight, null);
  assert.equal(testing.items, null);
});

test("summary marks a partial question total", () => {
  const summary = summarizeOutline(blueprintOutline(themed()));
  assert.equal(summary.courses, 2);
  assert.equal(summary.themes, 1);
  assert.equal(summary.items, 10);
  assert.equal(summary.coursesWithItems, 1);
  // Only some courses state items, so the description doesn't claim a total.
  const desc = blueprintDescription("Software Engineering", summary, blueprintFacts(themed()));
  assert.ok(desc.startsWith("Software Engineering exit exam blueprint (2016 E.C.): 2 courses in 1 theme"));
  assert.ok(!desc.includes("planned questions"));
});

test("falls back to the course-area structure", () => {
  const bp = {
    id: 2,
    department_id: 9,
    academic_year_ec: "2017",
    is_active: 1,
    themes: [],
    areas: [
      {
        weight_percentage: 30,
        course: { id: 77, name: "Database Systems" },
        competencies: [
          { question_count: 4, chapter: { name: "Normalization" }, topic: { name: "3NF" } },
          { question_count: "2", chapter: { name: "SQL" }, sub_topic: { name: "Joins" } },
        ],
      },
      { is_active: 0, course: { name: "Hidden course" } },
    ],
  } as unknown as RawBlueprint;
  const outline = blueprintOutline(bp);
  assert.equal(outline.length, 1);
  assert.equal(outline[0].name, null);
  assert.equal(outline[0].courses.length, 1);
  assert.equal(outline[0].courses[0].courseId, 77);
  assert.equal(outline[0].courses[0].items, 6);
  assert.equal(outline[0].courses[0].weight, 30);
  assert.deepEqual(outline[0].courses[0].chapters.map((c) => c.name), ["Normalization", "SQL"]);
});

test("only active blueprints with courses count as published", () => {
  assert.equal(isPublishedBlueprint(themed()), true);
  assert.equal(isPublishedBlueprint(themed({ is_active: false })), false);
  assert.equal(isPublishedBlueprint(themed({ is_active: "0" })), false);
  assert.equal(isPublishedBlueprint(themed({ themes: [] })), false);
  assert.equal(isPublishedBlueprint(null), false);
});

test("picks the newest published blueprint", () => {
  const old = themed({ id: 1, academic_year_ec: "2015" });
  const newest = themed({ id: 2, academic_year_ec: "2016" });
  const inactive = themed({ id: 3, academic_year_ec: "2017", is_active: false });
  const empty = themed({ id: 4, academic_year_ec: "2018", themes: [] });
  assert.equal(pickPublishedBlueprint([old, inactive, newest, empty])?.id, 2);
  assert.equal(pickPublishedBlueprint([inactive, empty]), null);
  assert.equal(pickPublishedBlueprint(undefined), null);
});

test("list rows: inactive or known-empty blueprints are not listed", () => {
  assert.equal(isListedBlueprint({ is_active: true, themes_count: 3 }), true);
  assert.equal(isListedBlueprint({ is_active: true, themes_count: 0 }), false);
  assert.equal(isListedBlueprint({ is_active: true, themes_count: 0, areas_count: 2 }), true);
  assert.equal(isListedBlueprint({ is_active: 0, themes_count: 3 }), false);
  assert.equal(isListedBlueprint({ is_active: true }), true);
  assert.equal(isListedBlueprint(null), false);
});

test("formats academic years without inventing a calendar", () => {
  assert.equal(formatAcademicYear("2016"), "2016 E.C.");
  assert.equal(formatAcademicYear("2016 E.C."), "2016 E.C.");
  assert.equal(formatAcademicYear("2015/16"), "2015/16");
  assert.equal(formatAcademicYear(null), null);
});
