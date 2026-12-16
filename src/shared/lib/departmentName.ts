/**
 * Department display names.
 *
 * Some department names in the CMS list several names for the same programme
 * separated by "||", e.g. "Management || Business Administration || Business
 * Management". Printed raw, the pipes leak into the UI. These helpers split
 * such names into readable parts.
 *
 * Plain functions (no React) so they can be unit tested and used in both
 * server and client components.
 */

const SEPARATOR = /\s*\|\|\s*/;

/**
 * Split a department name into its distinct parts, trimmed, with empty parts
 * and case-insensitive duplicates removed (first spelling wins).
 */
export function departmentNameParts(name: string | null | undefined): string[] {
  if (name == null) return [];
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const raw of String(name).split(SEPARATOR)) {
    const part = raw.replace(/\s+/g, " ").trim();
    if (!part) continue;
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(part);
  }
  return parts;
}

/**
 * Readable department name: the parts of a "||"-separated name joined with
 * " / ". A name without "||" comes back trimmed and otherwise unchanged.
 */
export function formatDepartmentName(name: string | null | undefined): string {
  return departmentNameParts(name).join(" / ");
}

/**
 * The first part of a department name as the primary name, and the remaining
 * parts as aliases (for places with room for only one short name).
 */
export function splitDepartmentName(name: string | null | undefined): {
  primary: string;
  aliases: string[];
} {
  const [primary = "", ...aliases] = departmentNameParts(name);
  return { primary, aliases };
}
