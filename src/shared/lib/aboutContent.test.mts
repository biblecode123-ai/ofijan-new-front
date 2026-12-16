import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as about from "./aboutContent.ts";
import { teamMembers } from "./teamData.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

/** True when a Next.js route folder with a page exists for an app path like "/exams/gat". */
function routeExists(href: string): boolean {
  const dir = path.join(root, "src/app", href);
  return ["page.tsx", "page.ts", "page.jsx"].some((f) => existsSync(path.join(dir, f)));
}

test("every product feature links to a real page", () => {
  for (const f of about.PRODUCT_FEATURES) {
    assert.ok(routeExists(f.href), `${f.title} links to ${f.href}, which has no page`);
  }
});

test("every leader has a real photo on disk", () => {
  assert.equal(teamMembers.length, 3);
  for (const m of teamMembers) {
    assert.ok(existsSync(path.join(root, "public", m.photo)), `missing photo for ${m.name}: ${m.photo}`);
  }
});

test("leadership names and roles match the confirmed details", () => {
  assert.deepEqual(
    teamMembers.map((m) => [m.name, m.role]),
    [
      ["Million Sime", "Chief Executive Officer (CEO)"],
      ["Tadele Shimelis", "Chief Technical Officer (CTO)"],
      ["Kebede Guta", "Marketing Manager"],
    ],
  );
});

test("about copy makes no unverified numeric claims", () => {
  const text = JSON.stringify(about) + JSON.stringify(teamMembers.map((m) => m.bio));
  // Student counts, pass rates and growth figures stay off until verified.
  assert.doesNotMatch(text, /\d+\s*%|\d[\d,]*\+|\d{2,}[\d,]*\s+(students|users|universities|partners|schools)/i);
  assert.doesNotMatch(text, /OFIJANA/);
});

test("section links point at unique anchors", () => {
  const ids = about.ABOUT_SECTIONS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes("partnerships"), "the hero's Partner with us button needs #partnerships");
});

test("official channels match the site's verified contacts", () => {
  const hrefs = about.OFFICIAL_CHANNELS.map((c) => c.href);
  assert.ok(hrefs.includes("mailto:support@ofijan.com"));
  assert.ok(hrefs.includes("https://t.me/ofijanexams"));
  assert.ok(hrefs.includes("https://www.tiktok.com/@ofijan_exams"));
});
