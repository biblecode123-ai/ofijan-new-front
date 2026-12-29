import test from "node:test";
import assert from "node:assert/strict";
import { getNextPage } from "./sitemapPagination.ts";

test("continues only while valid pagination metadata says another page exists", () => {
  assert.equal(getNextPage(1, 3, 20, 100), 2);
  assert.equal(getNextPage(2, 3, 20, 100), 3);
  assert.equal(getNextPage(3, 3, 20, 100), null);
});

test("stops when pagination metadata is absent or invalid", () => {
  assert.equal(getNextPage(1, null, 20, 100), null);
  assert.equal(getNextPage(1, undefined, 20, 100), null);
  assert.equal(getNextPage(1, 0, 20, 100), null);
  assert.equal(getNextPage(1, Number.NaN, 20, 100), null);
});

test("stops on empty pages and enforces the configured page ceiling", () => {
  assert.equal(getNextPage(1, 4, 0, 100), null);
  assert.equal(getNextPage(2, 40, 20, 2), null);
  assert.equal(getNextPage(1, 40, 20, 2), 2);
});

test("rejects invalid page inputs", () => {
  assert.equal(getNextPage(0, 3, 20, 100), null);
  assert.equal(getNextPage(1, 3, 20, 0), null);
});
