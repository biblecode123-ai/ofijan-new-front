import { NextRequest, NextResponse } from "next/server";
import { sanitizeVitalsRecord, type VitalsRecord } from "@shared/lib/webVitals";

/**
 * First-party ingestion for web-vitals field data (LCP/INP/CLS).
 *
 * Storage v1 is the host's structured log line (Vercel/host log retention) —
 * one JSON object per metric report, with request-level context (UA) attached.
 * No cookies, no query strings, no PII; the client sends path + session id
 * only. A durable store (backend table) can be added later without touching
 * the client, since records are validated here before any consumer sees them.
 */

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  // Single record per beacon (typical: 3 beacons per pageview), but accept a
  // small batch so retries/tools can coalesce if needed later.
  const candidates: unknown[] = Array.isArray(body) ? body.slice(0, 20) : [body];

  const accepted: VitalsRecord[] = [];
  for (const candidate of candidates) {
    const record = sanitizeVitalsRecord(candidate);
    if (record) accepted.push(record);
  }

  if (accepted.length === 0) {
    return NextResponse.json({ error: "no valid records" }, { status: 422 });
  }

  const ua = request.headers.get("user-agent") ?? "";
  for (const record of accepted) {
    // One structured line per metric — the field-data store v1.
    console.log(
      JSON.stringify({
        rum: record,
        ua,
      }),
    );
  }

  return new NextResponse(null, { status: 204 });
}
