import { NextRequest, NextResponse } from "next/server";
import {
  recordExamAttempt,
  getTopAttemptedExamIds,
} from "@shared/lib/examAttempts";

/**
 * Records exam attempts (POST) and exposes the most-attempted exam ids (GET).
 * Backed by an in-memory counter in the shared server module.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const examId = body?.examId ?? body?.exam_id;
    if (examId == null || examId === "") {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const count = recordExamAttempt(String(examId));
    return NextResponse.json({ ok: true, examId: String(examId), count });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}

export async function GET() {
  const ids = getTopAttemptedExamIds(50);
  return NextResponse.json({ ids }, { headers: { "Cache-Control": "no-store" } });
}
