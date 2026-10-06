import { NextResponse } from "next/server";
import { getHomepageDataServer } from "@shared/lib/serverApi";

export const revalidate = 60;

/** Aggregated homepage bundle — one request replaces six upstream API calls. */
export async function GET() {
  const data = await getHomepageDataServer();
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
