import "server-only";

import { cache } from "react";
import { API_BASE_URL_WITH_VERSION } from "./config";
import { findLeague, type LeagueSummary } from "./leagueData";

const FETCH_TIMEOUT_MS = 5_000;

/**
 * One league's name and entry XP for the league page's title, from the same
 * GET /v1/leagues list the leagues page loads in the browser (sent without a
 * token). Null when the backend can't be reached or the league isn't listed.
 */
export const getLeagueServer = cache(async (id: string): Promise<LeagueSummary | null> => {
  if (!/^\d{1,9}$/.test(id)) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL_WITH_VERSION}/leagues`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return findLeague(await res.json(), id);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
});
