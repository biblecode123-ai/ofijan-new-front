import { test } from "node:test";
import assert from "node:assert/strict";
import { getCategorySeo, faqBlocksText } from "./categorySeo.ts";

test("NGAT page carries the five team-written FAQs", () => {
  const seo = getCategorySeo("gat");
  assert.equal(seo.faqs.length, 5);
  assert.equal(seo.faqs[1].question, "What is the difference between GAT and NGAT?");
  for (const faq of seo.faqs) {
    assert.ok(faq.blocks && faq.blocks.length > 0, faq.question);
    // Structured data text must match the visible answer.
    assert.equal(faq.answer, faqBlocksText(faq.blocks!));
  }
  assert.match(seo.faqs[3].answer, /https:\/\/ngat\.ethernet\.edu\.et\//);
});

test("ordered lists are numbered in the plain-text answer", () => {
  const text = faqBlocksText([
    { type: "ol", items: [{ label: "A", text: "first" }, { text: "second" }] },
  ]);
  assert.equal(text, "1. A: first 2. second");
});
