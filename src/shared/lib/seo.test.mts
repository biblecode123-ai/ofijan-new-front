import { test } from "node:test";
import assert from "node:assert/strict";
import { absoluteUrl, buildPageMetadata, serializeJsonLd, breadcrumbJsonLd } from "./seo.ts";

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
