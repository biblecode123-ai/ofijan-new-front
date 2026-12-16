/**
 * Reads one league out of the GET /v1/leagues response
 * (`{ data: { leagues: [...] } }` or `{ leagues: [...] }`). Pure, so it can be
 * unit tested with `node --test`.
 */

export interface LeagueSummary {
  id: string;
  name: string;
  minXp: number | null;
  tier: number | null;
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function num(value: unknown): number | null {
  const n = Number(value);
  return value != null && value !== "" && Number.isFinite(n) ? n : null;
}

/** All leagues in the response that have an id and a name. */
export function leaguesFromResponse(json: unknown): LeagueSummary[] {
  if (!isRecord(json)) return [];
  const body = isRecord(json.data) ? json.data : json;
  const list = Array.isArray(body.leagues) ? body.leagues : [];
  return list.flatMap((item) => {
    if (!isRecord(item) || item.id == null) return [];
    const name = typeof item.name === "string" ? item.name.trim() : "";
    if (!name) return [];
    return [{ id: String(item.id), name, minXp: num(item.min_xp), tier: num(item.tier_order) }];
  });
}

/** The league with this id, or null. */
export function findLeague(json: unknown, id: string): LeagueSummary | null {
  return leaguesFromResponse(json).find((l) => l.id === String(id)) ?? null;
}
