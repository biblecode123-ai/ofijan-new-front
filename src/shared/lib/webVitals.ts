/**
 * First-party web-vitals RUM (LCP / INP / CLS).
 *
 * Field data pipeline: the collector below runs once per page load, reports
 * each metric once it becomes final, and beacons a compact JSON record to
 * /api/vitals (same origin). The route validates the record with
 * `sanitizeVitalsRecord` and logs it — first-party data with zero third-party
 * scripts.
 *
 * The pure part (record validation/normalization) lives here so `npm test`
 * exercises it directly (webVitals.test.mts); the browser side is guarded by
 * `typeof window` checks.
 */

export type VitalsMetricName = "LCP" | "INP" | "CLS";

export interface VitalsRecord {
  name: VitalsMetricName;
  /** Milliseconds (LCP/INP) or unitless score (CLS). */
  value: number;
  /** web-vitals rating: good | needs-improvement | poor. */
  rating: string;
  /** Unique per-navigation metric id (analysis side dedupes/aggregates on it). */
  id: string;
  /** Delta since the previous report of the same metric id. */
  delta: number;
  /** Page path only — query strings never leave the client. */
  path: string;
  /** Stable for the browser session so per-session aggregation works. */
  sessionId: string;
  ts: number;
  /** Trimmed attribution (element targets, timing breakdown) when present. */
  attribution?: Record<string, string | number>;
}

const VALID_METRICS: readonly VitalsMetricName[] = ["LCP", "INP", "CLS"];
const MAX_ID_LEN = 128;
const MAX_RATING_LEN = 24;
const MAX_PATH_LEN = 512;
const MAX_ATTR_STRING = 160;
const MAX_VALUE = 60_000; // 60s covers every metric; CLS scores are ≤ ~10
const MAX_ATTR_ENTRIES = 12;

/**
 * Validate + normalize an incoming metric report. Returns null for anything
 * that is not a well-formed record — used by both the /api/vitals route
 * (trust boundary) and the client sender (defense in depth).
 */
export function sanitizeVitalsRecord(input: unknown): VitalsRecord | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;

  const name = raw.name;
  if (typeof name !== "string" || !VALID_METRICS.includes(name as VitalsMetricName)) {
    return null;
  }

  const value = Number(raw.value);
  if (!Number.isFinite(value) || value < 0 || value > MAX_VALUE) return null;

  const delta = Number(raw.delta ?? 0);
  if (!Number.isFinite(delta) || delta < 0 || delta > MAX_VALUE) return null;

  const id = typeof raw.id === "string" ? raw.id.slice(0, MAX_ID_LEN) : "";
  if (!id) return null;

  const path = typeof raw.path === "string" ? raw.path.slice(0, MAX_PATH_LEN) : "/";
  const sessionId =
    typeof raw.sessionId === "string" ? raw.sessionId.slice(0, MAX_ID_LEN) : "";
  if (!sessionId) return null;

  const ts = Number(raw.ts);
  const record: VitalsRecord = {
    name: name as VitalsMetricName,
    value,
    rating:
      typeof raw.rating === "string" ? raw.rating.slice(0, MAX_RATING_LEN) : "unknown",
    id,
    delta,
    path,
    sessionId,
    ts: Number.isFinite(ts) ? ts : Date.now(),
  };

  const attr = raw.attribution;
  if (attr && typeof attr === "object" && !Array.isArray(attr)) {
    const cleaned: Record<string, string | number> = {};
    let kept = 0;
    for (const [key, val] of Object.entries(attr as Record<string, unknown>)) {
      if (kept >= MAX_ATTR_ENTRIES) break;
      if (typeof val === "string") {
        cleaned[key.slice(0, 48)] = val.slice(0, MAX_ATTR_STRING);
        kept += 1;
      } else if (typeof val === "number" && Number.isFinite(val)) {
        cleaned[key.slice(0, 48)] = val;
        kept += 1;
      }
    }
    if (kept > 0) record.attribution = cleaned;
  }

  return record;
}

/* ─── Browser side ────────────────────────────────────────────────────── */

const VITALS_ENDPOINT = "/api/vitals";

function sessionSampleRate(): number {
  const raw = Number(process.env.NEXT_PUBLIC_VITALS_SAMPLE_RATE);
  // Default 1 — Ofijan is in development; 100% sampling is the point.
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  return Math.min(raw, 1);
}

/** Deterministic per-session sampling: a session reports all metrics or none. */
function sessionInSample(sessionId: string): boolean {
  let hash = 0;
  for (let i = 0; i < sessionId.length; i += 1) {
    hash = (hash * 31 + sessionId.charCodeAt(i)) >>> 0;
  }
  return hash % 10_000 < sessionSampleRate() * 10_000;
}

function currentSessionId(): string | null {
  try {
    const existing = sessionStorage.getItem("ofijan_rum_sid");
    if (existing) return existing;
    const fresh = crypto.randomUUID();
    sessionStorage.setItem("ofijan_rum_sid", fresh);
    return fresh;
  } catch {
    // Private mode with storage disabled — still report, just without session
    // continuity (per-navigation id keeps the record valid).
    try {
      return crypto.randomUUID();
    } catch {
      return null;
    }
  }
}

function sendRecord(record: VitalsRecord): void {
  const body = JSON.stringify(record);
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      // Blob keeps the beacon's Content-Type as application/json.
      if (navigator.sendBeacon(VITALS_ENDPOINT, new Blob([body], { type: "application/json" }))) {
        return;
      }
    }
    void fetch(VITALS_ENDPOINT, {
      method: "POST",
      body,
      headers: { "Content-Type": "application/json" },
      keepalive: true,
    });
  } catch {
    /* RUM must never throw into the host page */
  }
}

let initialized = false;

/** Register LCP/INP/CLS observers. Idempotent; browser-only. */
export async function initWebVitals(): Promise<void> {
  if (initialized || typeof window === "undefined") return;
  const sessionId = currentSessionId();
  if (!sessionId || !sessionInSample(sessionId)) {
    initialized = true;
    return;
  }
  initialized = true;  try {
    // The attribution build adds element selectors + timing breakdowns —
    // exactly what future performance work needs to diagnose field data.
    const { onLCP, onINP, onCLS } = await import("web-vitals/attribution");
    const path = window.location.pathname;

    // Structural subset of the library's metric types — each report is
    // sanitized before sending, so extra library fields are dropped here.
    const report = (metric: {
      name: string;
      value: number;
      rating: string;
      id: string;
      delta: number;
      attribution?: object;
    }) => {
      const record = sanitizeVitalsRecord({
        ...metric,
        attribution: metric.attribution
          ? (metric.attribution as Record<string, unknown>)
          : undefined,
        path,
        sessionId,
        ts: Date.now(),
      });
      if (record) sendRecord(record);
    };

    onLCP(report);
    onINP(report);
    onCLS(report);
  } catch {
    /* script load failure must never surface */
  }
}
