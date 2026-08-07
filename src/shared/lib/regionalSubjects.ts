/**
 * Regional mother-tongue subjects for the Ethiopian primary curriculum
 * (grades 6–8).
 *
 * Each regional state teaches its own mother-tongue language as a subject, and
 * several regions teach more than one (e.g. Gambela: Nuer, Anuak, Majang).
 * Region labels come from the map/geocoder (e.g. "Oromia Region, Ethiopia"),
 * so keys are lowercase fragments matched case-insensitively, tolerating
 * spellings like Oromia/Oromiya and Tigray/Tigrai.
 *
 * ORDER MATTERS: longer needles must come before shorter ones so fragment
 * matching can't misclassify — e.g. "south west ethiopia" before
 * "south ethiopia", "benishangul-gumuz" before "benishangul".
 *
 * This is the frontend mirror of ofijan-backend/config/tutor.php — keep both
 * in sync when adding regions or languages.
 */

export const REGIONAL_SUBJECTS: Record<string, string[]> = {
  oromia: ["Afaan Oromoo"],
  oromiya: ["Afaan Oromoo"],
  tigray: ["Tigrigna"],
  tigrai: ["Tigrigna"],
  amhara: ["Amharic"],
  "addis ababa": ["Amharic"],
  "dire dawa": ["Amharic"],
  afar: ["Afar Language"],
  somali: ["Somali Language"],
  harari: ["Harari Language"],
  harar: ["Harari Language"],
  // Benishangul-Gumuz teaches several languages; list the main ones.
  "benishangul-gumuz": ["Berta Language", "Gumuz Language", "Shinasha Language", "Komo Language"],
  benishangul: ["Berta Language", "Gumuz Language", "Shinasha Language", "Komo Language"],
  // Gambela: Nuer, Anuak (Anywaa) and Majang are taught.
  gambela: ["Nuer Language", "Anuak Language", "Majang Language"],
  sidama: ["Sidaamu Afoo"],
  // South West Ethiopia (split from SNNPR in 2021).
  "south west ethiopia": ["Bench Language", "Sheko Language", "Kafa Language", "Dawro Language"],
  // South Ethiopia (split from SNNPR in 2023) + remaining SNNPR share the
  // southern cluster of mother-tongue subjects.
  "south ethiopia": ["Wolaytta Language", "Gamo Language", "Gofa Language", "Hadiyyisa Language", "Kambatta Language", "Gedeo Language", "Silte Language"],
  snnpr: ["Wolaytta Language", "Gamo Language", "Gofa Language", "Hadiyyisa Language", "Kambatta Language", "Gedeo Language", "Silte Language"],
};

/**
 * Mother-tongue subjects for a region label (case-insensitive fragment match),
 * or an empty array when the region is unknown / not provided.
 */
export function regionalSubjectsForRegion(region?: string | null): string[] {
  if (!region || region.trim() === "") return [];
  const r = region.trim().toLowerCase();
  for (const [needle, subjects] of Object.entries(REGIONAL_SUBJECTS)) {
    if (r.includes(needle)) return subjects;
  }
  return [];
}
