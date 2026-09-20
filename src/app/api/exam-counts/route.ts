import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@shared/lib/config";

/**
 * Server-side cache of true per-exam question counts.
 *
 * Why this exists: the backend metadata endpoints (`/exams/public/{id}`,
 * `/v1/allexams`) report `questions_count: null` for exams that actually have
 * questions. The authoritative per-exam source is the questions endpoint
 * (`/exams/public/{id}/questions`), which returns the real question array.
 * `/exams/statistics` has accurate counts but only for a curated subset.
 *
 * This route resolves the true count once per exam id, caches it in memory
 * with a TTL, and serves it to the client — so category/exam pages never
 * hammer the questions endpoint for every exam on every visit.
 */

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_IDS_PER_REQUEST = 30;
const FETCH_TIMEOUT_MS = 12_000;

/** In-memory cache keyed by exam id → { count, fetchedAt }. */
const countCache = new Map<string, { count: number; fetchedAt: number }>();

/** Hard cap to prevent unbounded memory growth on long-lived processes. */
const MAX_CACHE_ENTRIES = 500;

function evictStaleCache() {
  if (countCache.size <= MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  // Remove expired entries first, then oldest if still over cap.
  for (const [key, val] of countCache) {
    if (now - val.fetchedAt >= CACHE_TTL_MS) countCache.delete(key);
  }
  if (countCache.size <= MAX_CACHE_ENTRIES) return;
  const sorted = [...countCache.entries()].sort((a, b) => a[1].fetchedAt - b[1].fetchedAt);
  for (const [key] of sorted.slice(0, sorted.length - MAX_CACHE_ENTRIES)) {
    countCache.delete(key);
  }
}

/** Extract the questions array from any plausible response shape. */
function extractQuestionsArray(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  const obj = json as Record<string, unknown> | null;
  if (!obj) return [];
  if (Array.isArray(obj.questions)) return obj.questions as unknown[];
  const data = obj.data as Record<string, unknown> | unknown[] | undefined;
  if (Array.isArray(data)) return data as unknown[];
  if (data && typeof data === "object") {
    const q = (data as Record<string, unknown>).questions;
    if (Array.isArray(q)) return q as unknown[];
  }
  return [];
}

async function fetchTrueCount(examId: string, authToken?: string): Promise<number> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    // Try public endpoint first (works for public exams and guests)
    const headers: Record<string, string> = { Accept: "application/json" };
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

    let res = await fetch(`${API_BASE_URL}/exams/public/${examId}/questions`, {
      headers,
      signal: controller.signal,
      cache: "no-store",
    });

    // 403 on public endpoint means premium-gated — fall back to authed endpoint
    // so logged-in plan-holders get their real counts. Use a fresh controller
    // so the second fetch gets the full timeout rather than sharing with the first.
    if (res.status === 403 && authToken) {
      clearTimeout(timeout);
      const ctrl2 = new AbortController();
      const t2 = setTimeout(() => ctrl2.abort(), FETCH_TIMEOUT_MS);
      try {
        res = await fetch(`${API_BASE_URL}/exams/${examId}/questions`, {
          headers,
          signal: ctrl2.signal,
          cache: "no-store",
        });
      } finally {
        clearTimeout(t2);
      }
    }

    if (!res.ok) return 0;
    // The backend BOM-prefixes some responses (e.g. /dept-list), which makes
    // res.json() throw. Read the text and strip a leading UTF-8 BOM first.
    const text = await res.text();
    const json = JSON.parse(text.replace(/^\uFEFF/, ""));

    // The guest questions payload carries limit_info with the REAL total
    // question count (e.g. total_questions: 24, question_limit: 10 for
    // guests). The returned array is capped at question_limit, so prefer
    // limit_info.total_questions over the array length — otherwise we
    // under-report every exam guests can only partially access.
    const obj = json as Record<string, unknown> | null;
    const data = obj?.data as Record<string, unknown> | undefined;
    const limitInfo = (data?.limit_info ?? obj?.limit_info) as
      | Record<string, unknown>
      | undefined;
    const total = Number(limitInfo?.total_questions);
    if (Number.isFinite(total) && total > 0) return total;
    return extractQuestionsArray(json).length;
  } catch {
    return 0;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const ids = (searchParams.get("ids") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_IDS_PER_REQUEST);

  if (ids.length === 0) {
    return NextResponse.json({ counts: {} });
  }

  // Forward the caller's auth token so premium-gated exams resolve
  // their real question counts for logged-in plan-holders.
  const authHeader = request.headers.get("authorization");
  const authToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;

  const now = Date.now();
  const counts: Record<string, number> = {};
  const misses: string[] = [];

  for (const id of ids) {
    const cached = countCache.get(id);
    if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
      counts[id] = cached.count;
    } else {
      misses.push(id);
    }
  }

  // Evict expired/old entries before storing new ones to cap memory usage.
  evictStaleCache();

  // Resolve cache misses concurrently, then store them.
  await Promise.all(
    misses.map(async (id) => {
      const count = await fetchTrueCount(id, authToken);
      countCache.set(id, { count, fetchedAt: Date.now() });
      counts[id] = count;
    }),
  );

  return NextResponse.json({ counts, cached: ids.length - misses.length, total: ids.length }, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
