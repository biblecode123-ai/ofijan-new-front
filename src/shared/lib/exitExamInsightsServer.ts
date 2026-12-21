import "server-only";

import { cache } from "react";
import { API_BASE_URL } from "./config";
import { parseInsights, type ExitExamInsights } from "./exitExamInsights";

/** Aggregate practice results; null when the backend is unreachable or has none. */
export const getExitExamInsightsServer = cache(async (): Promise<ExitExamInsights | null> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${API_BASE_URL}/v1/insights/exit-exam`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 21600 },
    });
    if (!res.ok) return null;
    return parseInsights(await res.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
});
