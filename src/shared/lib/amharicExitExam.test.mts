import { test } from "node:test";
import assert from "node:assert/strict";
import {
  amharicBlueprintHeading,
  amharicDepartmentHeading,
  amharicDepartmentYearHeading,
  amharicDepartmentYearKeywords,
  amharicYearHeading,
  amharicYearKeywords,
  amharicYearLabel,
} from "./amharicExitExam.ts";

test("department and year headings keep the English department name", () => {
  assert.equal(amharicDepartmentHeading("Accounting and Finance"), "Accounting and Finance የመውጫ ፈተና ጥያቄዎችና መልሶች");
  assert.equal(
    amharicDepartmentYearHeading("Accounting and Finance", "2016"),
    "Accounting and Finance የ2016 ዓ.ም. የመውጫ ፈተና ጥያቄዎችና መልሶች",
  );
  assert.equal(amharicBlueprintHeading("Nursing"), "Nursing የመውጫ ፈተና ብሉፕሪንት");
});

test("year headings and labels use the Ethiopian calendar year", () => {
  assert.equal(amharicYearHeading("2017"), "የ2017 ዓ.ም. የመውጫ ፈተና ጥያቄዎችና መልሶች");
  assert.equal(amharicYearLabel("2017"), "የ2017 ዓ.ም. የመውጫ ፈተና");
});

test("keywords include the mixed Amharic and English forms students type", () => {
  assert.deepEqual(amharicDepartmentYearKeywords("Accounting", "2016"), ["Accounting የመውጫ ፈተና 2016", "Accounting የ2016 የመውጫ ፈተና"]);
  assert.ok(amharicYearKeywords("2016").includes("የ2016 የመውጫ ፈተና"));
});
