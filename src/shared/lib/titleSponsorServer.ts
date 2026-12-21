import "server-only";

import { cache } from "react";

import { parseTitleSponsor, type TitleSponsorPayload } from "./ads/titleSponsor";
import { API_BASE_URL } from "./config";

/**
 * How long a page may show the sponsor data it was rendered with. A
 * deactivation or a newly published change reaches the website within this
 * time. It also caps how long the pages that show the sponsor stay cached.
 */
export const TITLE_SPONSOR_REVALIDATE_SECONDS = 300;
const TIMEOUT_MS = 4_000;

/**
 * The published title sponsor, or null (none, or the API is unreachable: the
 * page then renders without it rather than failing). One request per render.
 */
export const getTitleSponsorServer = cache(async (): Promise<TitleSponsorPayload | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}/v1/title-sponsor`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: TITLE_SPONSOR_REVALIDATE_SECONDS, tags: ["title-sponsor"] },
    });
    if (!res.ok) return null;
    return parseTitleSponsor(await res.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
});
