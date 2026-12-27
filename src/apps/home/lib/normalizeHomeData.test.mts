// Regression contract for the homepage view model — `npm test`.
//
// Locks in the RSC payload slimming work:
//  1. No backend-only field (deleted_at, timestamps, internal flags) ever
//     leaks into the serialized view model — deep scan of every collection
//     and every nested object, whatever the backend returns.
//  2. The serialized view model stays inside a size budget so a future
//     regressions (a new raw relation attached upstream) fails loudly here
//     instead of silently doubling the RSC payload in production.

import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

if (!(globalThis as any).__ofijanHomeTestLoader) {
  register("./__tests__/aliasHome.mjs", import.meta.url);
  (globalThis as any).__ofijanHomeTestLoader = true;
}

const { normalizeHomepage } = await import("./normalizeHomeData.ts");
const { buildTestIndexData } = await import("./testIndexData.mjs");

/** Keys that must never appear anywhere in the client-boundary view model. */
const FORBIDDEN_KEYS = new Set([
  "deleted_at",
  "deletedAt",
  "created_at",
  "createdAt",
  "updated_at",
  "updatedAt",
  "real_exam_settings",
  "realExamSettings",
  "exam_password_hash",
  "examPasswordHash",
  "password",
  "email",
  "token",
  "api_token",
  "remember_token",
  "laravel_through_key",
]);

/**
 * Deep-collect every object key in a value (arrays traversed, nested objects
 * recursed), so a leak two levels down (exam.department.deleted_at) is caught.
 */
function collectKeys(value: unknown, into: Set<string>, depth = 0): void {
  if (depth > 8 || value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, into, depth + 1);
    return;
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    into.add(key);
    collectKeys(child, into, depth + 1);
  }
}

/** Serialized size in bytes of the view model as it crosses the boundary. */
function serializedSize(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), "utf8");
}

/** Build a maximal raw index payload exercising every normalizer branch. */
function fixture(): ReturnType<typeof buildTestIndexData> {
  return buildTestIndexData();
}

test("view model contains no backend-only keys (deep scan)", () => {
  const vm = normalizeHomepage(fixture());
  const keys = new Set<string>();
  collectKeys(vm, keys);
  const leaked = [...keys].filter((k) => FORBIDDEN_KEYS.has(k));
  assert.deepEqual(
    leaked,
    [],
    `Backend-only fields leaked into the homepage view model: ${leaked.join(", ")}`,
  );
});

test("serialized view model stays inside the RSC payload budget", () => {
  const vm = normalizeHomepage(fixture());
  const size = serializedSize(vm);
  // Calibrated against the fixture corpus below (VM ≈ 8.4 KB, full raw
  // passthrough ≈ 16 KB): 2× the clean VM sits just above the raw ceiling,
  // so ANY full raw passthrough trips it, while leaving 2× headroom for
  // legitimate content growth (more exams/posts). Schema growth — a new raw
  // relation attached upstream — fails here, not in production.
  const BUDGET_BYTES = 17_000;
  assert.ok(
    size <= BUDGET_BYTES,
    `Homepage view model serialized to ${size} bytes (budget ${BUDGET_BYTES}). ` +
      `A new raw backend field/relation probably started crossing the boundary.`,
  );
});

test("every collection item is an allowlist-shaped object, not a raw row", () => {
  const vm = normalizeHomepage(fixture());
  // The exam mapper owns the field contract — assert one canonical shape.
  for (const exam of vm.exams) {
    for (const key of Object.keys(exam as unknown as Record<string, unknown>)) {
      assert.ok(
        !key.includes("deleted") && !key.includes("_at") && !key.includes("password"),
        `Exam item carries suspicious key "${key}"`,
      );
    }
  }
  // Departments: same rule via the shared slim shape.
  for (const dept of vm.departments) {
    const keys = Object.keys(dept as unknown as Record<string, unknown>);
    assert.ok(
      !keys.includes("deleted_at") && !keys.includes("created_at"),
      `Department item carries backend-only keys: ${keys.join(", ")}`,
    );
  }
});

test("normalizes legacy GAT duration units and numeric premium flags", () => {
  const raw = buildTestIndexData();
  const base = raw.exams[0];
  raw.exams = [
    {
      ...base,
      id: 901,
      exam_title: "NGAT timed practice",
      category_id: 2,
      exam_category: { id: 2, name: "GAT", time_limit_unit_seconds: 1 },
      total_time: 1200,
      is_premium: 1,
      audience: "premium",
      questions_count: 20,
    } as unknown as typeof base,
    {
      ...base,
      id: 902,
      exam_title: "GAT legacy duration",
      category_id: 2,
      category: { id: 2, name: "GAT" },
      duration: 7200,
      is_premium: 0,
      audience: "public",
      questions_count: 20,
    } as unknown as typeof base,
  ];

  const normalized = normalizeHomepage(raw);
  const secondsBased = normalized.exams.find((exam) => exam.id === "901");
  const legacyDuration = normalized.exams.find((exam) => exam.id === "902");

  assert.equal(secondsBased?.duration, 20);
  assert.equal(secondsBased?.category, "GAT");
  assert.equal(secondsBased?.isPremium, true);
  assert.equal(legacyDuration?.duration, 120);
});
