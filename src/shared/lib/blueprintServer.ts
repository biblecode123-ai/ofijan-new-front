import "server-only";

import { API_BASE_URL } from "./config";
import { EXIT_EXAM_CATEGORY_ID, buildExitExamDepartmentIndex, cleanDepartmentName } from "./exitExamDepartments";
import { formatDepartmentName } from "./departmentName";
import { isListedBlueprint, type RawBlueprint } from "../../features/blueprint/publicBlueprint";

/**
 * Server-side reads for the public blueprint pages.
 *
 * Only the backend's public read-only routes are used (`/v1/blueprints/...`,
 * registered without auth in routes/api/v1/blueprint.php; the write routes
 * there require an admin). No token is sent, so nothing a signed-in user may
 * see can leak into a page that is cached and shown to everyone.
 *
 * Results are kept in memory for an hour and served stale for up to a day if
 * the backend fails, so a backend hiccup neither empties the directory nor
 * caches an error page. A refresh after the hour happens in the background.
 * The site runs as one long-lived Node server (cPanel), so the memory copy is
 * shared by all requests.
 */

const FETCH_TIMEOUT_MS = 10_000;
const FRESH_MS = 60 * 60 * 1000;
const STALE_MAX_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 400;

interface Entry<T> {
  value: T;
  at: number;
}

const store = new Map<string, Entry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

function load<T>(key: string, loader: () => Promise<T>): Promise<T> {
  let p = inFlight.get(key) as Promise<T> | undefined;
  if (!p) {
    p = loader()
      .then((value) => {
        if (store.size >= MAX_ENTRIES && !store.has(key)) {
          const oldest = store.keys().next().value;
          if (oldest !== undefined) store.delete(oldest);
        }
        store.set(key, { value, at: Date.now() });
        return value;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, p);
  }
  return p;
}

/** Fresh copy, else stale copy (refreshing in the background), else a blocking load. */
async function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const hit = store.get(key) as Entry<T> | undefined;
  const age = hit ? Date.now() - hit.at : Infinity;
  if (hit && age < FRESH_MS) return hit.value;
  if (hit && age < STALE_MAX_MS) {
    load(key, loader).catch(() => {});
    return hit.value;
  }
  return load(key, loader);
}

/** Cached value if one exists (starting a load if not), without waiting. */
function peek<T>(key: string, loader: () => Promise<T>): T | null {
  const hit = store.get(key) as Entry<T> | undefined;
  cached(key, loader).catch(() => {});
  return hit && Date.now() - hit.at < STALE_MAX_MS ? hit.value : null;
}

class UpstreamError extends Error {
  constructor(public status: number, path: string) {
    super(`Blueprint API ${path} answered ${status || "no response"}`);
  }
}

async function getJson(path: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      // Next caches only 200 responses, so an error is never kept. A
      // time-based cache (not no-store) also keeps the hourly-revalidated
      // exit exam pages static when they peek at the blueprint list.
      next: { revalidate: 600 },
    });
    if (!res.ok) throw new UpstreamError(res.status, path);
    const raw = (await res.text()).replace(/^﻿/, "");
    return JSON.parse(raw);
  } catch (e) {
    if (e instanceof UpstreamError) throw e;
    throw new UpstreamError(0, path);
  } finally {
    clearTimeout(timeout);
  }
}

function listOf(json: unknown): Record<string, unknown>[] {
  const data = (json as { data?: unknown })?.data ?? json;
  return Array.isArray(data) ? (data.filter((x) => x && typeof x === "object") as Record<string, unknown>[]) : [];
}

/* ─── One department's blueprints ───────────────────────────────────────── */

export type BlueprintTreeResult =
  | { status: "ok"; blueprints: RawBlueprint[] }
  /** The backend refused an anonymous read: the blueprint is not public. */
  | { status: "restricted" };

/** Full blueprint tree for a department. Throws when the backend fails and no copy is held. */
export function getBlueprintTreeServer(departmentId: string): Promise<BlueprintTreeResult> {
  return cached(`tree:${departmentId}`, async () => {
    try {
      const json = await getJson(`/v1/blueprints/tree/${encodeURIComponent(departmentId)}`);
      return { status: "ok", blueprints: listOf(json) as unknown as RawBlueprint[] } as const;
    } catch (e) {
      const status = (e as UpstreamError).status;
      if (status === 401 || status === 403) return { status: "restricted" } as const;
      // The department exists (checked by the caller) but has no blueprint route data.
      if (status === 404) return { status: "ok", blueprints: [] } as const;
      throw e;
    }
  });
}

/* ─── Department list ───────────────────────────────────────────────────── */

/** Backend /dept-list (all departments with counts), shared by the loaders below. */
function getDeptList(): Promise<Record<string, unknown>[]> {
  return cached("dept-list", async () => listOf(await getJson("/dept-list")));
}

/* ─── Directory ─────────────────────────────────────────────────────────── */

export interface BlueprintDirectoryEntry {
  id: number;
  name: string;
  abbreviation: string | null;
  /** Exit Exam practice exams in this department (from the department list). */
  examsCount: number;
  /** Readable practice page, when the department has one. */
  practicePath: string | null;
  /** Academic year of the newest listed blueprint, as recorded. */
  academicYear: string | null;
}

const VERIFY_CONCURRENCY = 4;

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

async function loadDirectory(): Promise<BlueprintDirectoryEntry[]> {
  // Department list for exam counts, the Exit Exam category and the
  // readable practice addresses. The directory still loads without it.
  const deptList = await getDeptList().catch(() => [] as Record<string, unknown>[]);
  const byId = new Map(deptList.map((d) => [String(d.id), d]));
  const practice = new Map(buildExitExamDepartmentIndex(deptList as never).map((d) => [d.id, d.path]));

  // Departments that have at least one blueprint record in the database.
  let candidates: Record<string, unknown>[];
  try {
    candidates = listOf(await getJson("/v1/blueprints/departments"));
  } catch {
    // Same fact from the department list's blueprints_count (a database
    // count, not the hard-coded id list).
    if (deptList.length === 0) throw new UpstreamError(0, "/dept-list");
    candidates = deptList.filter((d) => Number(d.blueprints_count) > 0);
  }

  candidates = candidates.filter((d) => {
    if (!d?.id || !String(d.name ?? "").trim()) return false;
    const dept = byId.get(String(d.id));
    const cat = d.exam_category_id ?? d.category_id ?? dept?.exam_category_id ?? dept?.category_id;
    // Unknown categories are not assumed to be Exit Exam departments.
    return cat != null && Number(cat) === EXIT_EXAM_CATEGORY_ID;
  });

  // Keep departments with an active blueprint that isn't empty. When this
  // light check can't be made, the department stays listed (it does have a
  // blueprint record) and its own page decides whether it is indexed.
  const verified = await mapLimit(candidates, VERIFY_CONCURRENCY, async (d) => {
    try {
      const rows = listOf(await getJson(`/v1/blueprints/department/${encodeURIComponent(String(d.id))}`)) as unknown as RawBlueprint[];
      const listed = rows.filter(isListedBlueprint);
      if (listed.length === 0) return null;
      const newest = [...listed].sort((a, b) => String(b.academic_year_ec ?? "").localeCompare(String(a.academic_year_ec ?? "")))[0];
      return { d, academicYear: String(newest?.academic_year_ec ?? "").trim() || null };
    } catch {
      return { d, academicYear: null };
    }
  });

  return verified
    .filter((v): v is { d: Record<string, unknown>; academicYear: string | null } => v !== null)
    .map(({ d, academicYear }) => {
      const id = String(d.id);
      const listRow = byId.get(id);
      return {
        id: Number(d.id),
        name: formatDepartmentName(cleanDepartmentName(String(d.name))),
        abbreviation: (String(d.abbreviation ?? listRow?.abbreviation ?? "").trim() || null),
        examsCount: Number(listRow?.exams_count ?? 0) || 0,
        practicePath: practice.get(id) ?? null,
        academicYear,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Departments with a listed (active, non-empty) blueprint. Throws when the
 * backend fails and no copy is held.
 */
export function getBlueprintDirectoryServer(): Promise<BlueprintDirectoryEntry[]> {
  return cached("directory", loadDirectory);
}

/** The directory if already loaded (never waits); null otherwise. */
export function peekBlueprintDirectory(): BlueprintDirectoryEntry[] | null {
  return peek("directory", loadDirectory);
}

/* ─── Department metadata ───────────────────────────────────────────────── */

export interface BlueprintDepartmentInfo {
  id: number;
  name: string;
  abbreviation: string | null;
  examsCount: number;
  practicePath: string | null;
  isExitExam: boolean;
}

/**
 * Name and practice link for a department, from the cached department list,
 * else the public department endpoint. Null when the department doesn't
 * exist; throws when neither source answers.
 */
export async function getBlueprintDepartmentInfo(departmentId: string): Promise<BlueprintDepartmentInfo | null> {
  let list: Record<string, unknown>[] = [];
  let row: Record<string, unknown> | undefined;
  try {
    list = await getDeptList();
    row = list.find((d) => String(d.id) === departmentId);
  } catch {
    row = await cached(`department:${departmentId}`, async () => {
      try {
        const json = (await getJson(`/v1/departments/${encodeURIComponent(departmentId)}`)) as { data?: unknown };
        const data = (json?.data ?? json) as Record<string, unknown>;
        return ((data?.department as Record<string, unknown>) ?? data) || undefined;
      } catch (e) {
        if ((e as UpstreamError).status === 404) return undefined;
        throw e;
      }
    });
  }
  if (!row || !String(row.name ?? "").trim()) return null;
  const practice = buildExitExamDepartmentIndex(list as never).find((d) => d.id === departmentId);
  const cat = row.exam_category_id ?? row.category_id;
  // Blueprint pages are an Exit Exam product surface; do not expose or index
  // unrelated departments even when a blueprint record exists for them.
  if (cat == null || Number(cat) !== EXIT_EXAM_CATEGORY_ID) return null;
  return {
    id: Number(row.id),
    name: formatDepartmentName(cleanDepartmentName(String(row.name))),
    abbreviation: String(row.abbreviation ?? "").trim() || null,
    examsCount: Number(row.exams_count ?? 0) || 0,
    practicePath: practice?.path ?? null,
    isExitExam: true,
  };
}
