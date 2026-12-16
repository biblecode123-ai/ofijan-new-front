import { test } from "node:test";
import assert from "node:assert/strict";
import {
  departmentNameParts,
  formatDepartmentName,
  splitDepartmentName,
} from "./departmentName.ts";

test("joins '||'-separated names with ' / '", () => {
  assert.equal(
    formatDepartmentName("Management || Business Administration || Business Management"),
    "Management / Business Administration / Business Management"
  );
  assert.equal(formatDepartmentName("Accounting||Finance"), "Accounting / Finance");
});

test("plain names come back trimmed and unchanged", () => {
  assert.equal(formatDepartmentName("Computer Science"), "Computer Science");
  assert.equal(formatDepartmentName("  Civil   Engineering "), "Civil Engineering");
});

test("drops empty parts and case-insensitive duplicates", () => {
  assert.deepEqual(
    departmentNameParts("Management || || management ||Business Management||"),
    ["Management", "Business Management"]
  );
});

test("null, undefined and empty input give an empty name", () => {
  assert.equal(formatDepartmentName(null), "");
  assert.equal(formatDepartmentName(undefined), "");
  assert.equal(formatDepartmentName("  ||  "), "");
  assert.deepEqual(departmentNameParts(""), []);
});

test("splits into a primary name and aliases", () => {
  assert.deepEqual(
    splitDepartmentName("Management || Business Administration || Business Management"),
    { primary: "Management", aliases: ["Business Administration", "Business Management"] }
  );
  assert.deepEqual(splitDepartmentName("Nursing"), { primary: "Nursing", aliases: [] });
  assert.deepEqual(splitDepartmentName(null), { primary: "", aliases: [] });
});
