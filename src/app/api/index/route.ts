import { NextResponse } from "next/server";
import { getIndexDataServer } from "@shared/lib/serverApi";

export const revalidate = 60;

/** Cached index payload for client revalidation without hitting the remote API directly. */
export async function GET() {
  const data = await getIndexDataServer();
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    },
  });
}
