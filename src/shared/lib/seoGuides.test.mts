import { test } from "node:test";
import assert from "node:assert/strict";
import { SEO_GUIDES, guideDate, guideSources } from "./seoGuides.ts";

test("every guide says when it was published and updated", () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const guide of SEO_GUIDES) {
    assert.match(guide.published, /^\d{4}-\d{2}-\d{2}$/, guide.slug);
    assert.ok(guide.published <= guide.updated && guide.updated <= today, guide.slug);
  }
  assert.equal(guideDate("2026-12-24"), "24 December 2026");
});

test("sources are official outside pages, and every NGAT guide has one", () => {
  for (const guide of SEO_GUIDES) {
    for (const source of guideSources(guide)) assert.match(new URL(source.href).hostname, /\.gov\.et$|\.edu\.et$/, source.href);
    if (guide.category === "NGAT / GAT") assert.ok(guideSources(guide).length > 0, guide.slug);
  }
});
