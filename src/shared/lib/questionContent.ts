import { BACKEND_URL } from "./config";

/** Resolve stored Laravel image paths against the backend origin. */
export function resolveQuestionMediaUrl(value: string | null | undefined): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/storage/")) return `${BACKEND_URL}${raw}`;
  if (raw.startsWith("storage/")) return `${BACKEND_URL}/${raw}`;
  if (raw.startsWith("/")) return `${BACKEND_URL}${raw}`;
  return `${BACKEND_URL}/storage/${raw.replace(/^\/+/, "")}`;
}
