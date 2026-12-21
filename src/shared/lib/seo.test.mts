import { test } from "node:test";
import assert from "node:assert/strict";
import { absoluteUrl, buildPageMetadata, fitMetaDescription, serializeJsonLd, breadcrumbJsonLd } from "./seo.ts";

test("absoluteUrl builds clean canonical URLs", () => {
  assert.equal(absoluteUrl("/"), "https://ofijan.com");
  assert.equal(absoluteUrl("exams/gat/"), "https://ofijan.com/exams/gat");
  assert.equal(absoluteUrl("https://example.com/x"), "https://example.com/x");
});

test("each page gets its own canonical and branded social title", () => {
  const meta = buildPageMetadata({ title: "GAT Exams", description: "d", path: "/exams/gat" });
  assert.equal(meta.title, "GAT Exams");
  assert.equal((meta.alternates as { canonical: string }).canonical, "https://ofijan.com/exams/gat");
  assert.equal((meta.openGraph as { url: string }).url, "https://ofijan.com/exams/gat");
  assert.equal((meta.openGraph as { title: string }).title, "GAT Exams | Ofijan");
  assert.equal(meta.robots, undefined);
});

test("noIndex pages are kept out of the index", () => {
  const meta = buildPageMetadata({ title: "Search", description: "d", path: "/search", noIndex: true });
  assert.deepEqual((meta.robots as { index: boolean }).index, false);
});

test("JSON-LD cannot break out of its script tag", () => {
  const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
  assert.ok(!out.includes("</script>"));
});

test("breadcrumbs use absolute URLs in order", () => {
  const b = breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Exams", path: "/exams" }]);
  assert.equal(b.itemListElement[1].item, "https://ofijan.com/exams");
  assert.equal(b.itemListElement[1].position, 2);
});

test("meta descriptions are normalized and capped at 160 characters", () => {
  const short = "  A concise   description for students.  ";
  assert.equal(fitMetaDescription(short), "A concise description for students.");

  const long = "Prepare for Ethiopian university exit exams with department-based questions, verified answers, detailed explanations, timed mock examinations, study resources and performance tracking for every student on Ofijan.";
  const result = fitMetaDescription(long);
  assert.ok(result.length <= 160, `Expected <=160 characters, received ${result.length}`);
  assert.ok(result.endsWith("…"));
  assert.ok(!result.includes("  "));
});

test("meta descriptions retain complete words when truncating", () => {
  const result = fitMetaDescription("one two three four five six seven eight nine ten", 20);
  assert.equal(result, "one two three four…");
});

test("absolute page titles and metadata use the supplied title consistently", () => {
  const meta = buildPageMetadata({
    title: "Ethiopia NGAT (GAT) Practice Questions",
    description: "Prepare for Ethiopia's NGAT with reasoning practice.",
    path: "/exams/gat",
  });
  assert.equal(meta.title, "Ethiopia NGAT (GAT) Practice Questions");
  assert.equal((meta.openGraph as { title: string }).title, "Ethiopia NGAT (GAT) Practice Questions | Ofijan");
  assert.equal(meta.description, "Prepare for Ethiopia's NGAT with reasoning practice.");
});
