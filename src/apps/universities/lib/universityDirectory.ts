/**
 * Pure helpers for the public universities directory (/student/universities).
 *
 * The server page renders the directory from these so the university names,
 * links and FAQ are in the first HTML that search engines read. Everything
 * here is derived from the backend's /v1/universities records; nothing is
 * invented, and fields the backend leaves empty stay empty.
 */

import { BACKEND_URL } from "../../../shared/lib/config.ts";

export const UNIVERSITIES_PATH = "/student/universities";

/**
 * University media is stored by Laravel under public/storage. Older seeded
 * records used the frontend host (ofijan.com) for those paths, which serves
 * the Next.js app rather than Laravel's public disk. Resolve those legacy
 * URLs to the API/storage host before rendering them with next/image.
 */
export function resolveUniversityMediaUrl(value: unknown): string {
  const raw = text(value);
  if (!raw) return "";

  try {
    const url = new URL(raw, BACKEND_URL);
    const isStoragePath = url.pathname.startsWith("/storage/");
    const isFrontendHost = ["ofijan.com", "www.ofijan.com"].includes(url.hostname.toLowerCase());
    if (isStoragePath && (isFrontendHost || !/^https?:/i.test(raw))) {
      return `${BACKEND_URL}${url.pathname}${url.search}${url.hash}`;
    }
    return raw;
  } catch {
    return raw;
  }
}

/** Minimum length for one narrative field to count as substantive profile content. */
export const MIN_INDEXABLE_DESCRIPTION = 80;

export type Generation = 1 | 2 | 3 | 4;

export interface DirectoryUniversity {
  id: string;
  name: string;
  /** Amharic name; empty when not recorded or the same as `name`. */
  nameAm: string;
  slug: string;
  path: string;
  type: "public" | "private";
  generation: Generation | null;
  city: string;
  region: string;
  description: string;
  history: string;
  mission: string;
  vision: string;
  generalNotes: string;
  shortName: string;
  coverImage: string;
  address: string;
  email: string;
  phone: string;
  phoneAlternative: string;
  establishedYear: number | null;
  profileVerifiedAt: string | null;
  profileSources: Array<{ label: string; url: string; supports?: string[] }>;
  campusDetails: Array<{ id: number; name: string; city: string; address: string; description: string; mapUrl: string }>;
  programDetails: Array<{ id: number; name: string; college: string; degreeLevel: string; durationYears: number | null; description: string; admissionRequirements: string; campusId: number | null }>;
  campuses: number;
  /** Number of academic programmes recorded by the public directory endpoint. */
  programsCount: number;
  /** Road distance from Addis Ababa in km, as recorded; public universities only, else null. */
  distanceKm: number | null;
  /** Students on Ofijan who chose this university. */
  ofijanStudents: number;
  reviews: number;
  averageRating: number | null;
  website: string;
  logo: string;
  updatedAt: string | null;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

function count(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** "Bahir Dar University" -> "bahir-dar-university". */
export function slugifyUniversityName(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function universityPath(slugOrId: string): string {
  return `${UNIVERSITIES_PATH}/${encodeURIComponent(slugOrId)}`;
}

function toGeneration(value: unknown): Generation | null {
  const n = Number(String(value ?? "").replace(/[^0-9]/g, ""));
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : null;
}

/** Normalise one backend record. Returns null for records without an id or name. */
export function toDirectoryUniversity(raw: unknown): DirectoryUniversity | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = text(r.id);
  const name = text(r.name_en) || text(r.name) || text(r.name_am);
  if (!id || !name) return null;
  if (r.is_published === false) return null;

  const slug = text(r.slug) || slugifyUniversityName(name) || id;
  const type = text(r.institution_type).toLowerCase() === "private" ? "private" : "public";
  const rating = Number(r.average_rating ?? r.reviews_avg_rating);
  const reviews = count(r.total_reviews ?? r.reviews_count);
  const stats = (r.statistics && typeof r.statistics === "object" ? r.statistics : {}) as Record<string, unknown>;
  const nameAm = text(r.name_am);
  const distance = count(r.distance_from_aa_km ?? r.distance_from_addis ?? stats.distance_from_addis);

  return {
    id,
    name,
    nameAm: nameAm && nameAm !== name ? nameAm : "",
    slug,
    path: universityPath(slug),
    type,
    generation: type === "public" ? toGeneration(r.generation) : null,
    city: text(r.city),
    region: text(r.region),
    description: text(r.description),
    history: text(r.history),
    mission: text(r.mission),
    vision: text(r.vision),
    generalNotes: text(r.general_notes),
    shortName: text(r.short_name),
    coverImage: resolveUniversityMediaUrl(r.cover_image),
    address: text(r.address),
    email: text(r.email),
    phone: text(r.phone),
    phoneAlternative: text(r.phone_alternative),
    establishedYear: count(r.established_year) || null,
    profileVerifiedAt: text(r.profile_verified_at) || null,
    profileSources: Array.isArray(r.profile_sources)
      ? r.profile_sources.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const source = item as Record<string, unknown>;
          const url = text(source.url);
          if (!/^https?:\/\//i.test(url)) return [];
          return [{
            label: text(source.label) || url,
            url,
            supports: Array.isArray(source.supports) ? source.supports.map(text).filter(Boolean) : [],
          }];
        })
      : [],
    campusDetails: Array.isArray(r.campuses)
      ? r.campuses.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const campus = item as Record<string, unknown>;
          return [{
            id: count(campus.id),
            name: text(campus.name) || text(campus.campus_name),
            city: text(campus.city),
            address: text(campus.address),
            description: text(campus.description),
            mapUrl: text(campus.map_url),
          }];
        }).filter((item) => item.name)
      : [],
    programDetails: Array.isArray(r.programs)
      ? r.programs.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const program = item as Record<string, unknown>;
          return [{
            id: count(program.id),
            name: text(program.name),
            college: text(program.college),
            degreeLevel: text(program.degree_level),
            durationYears: Number.isFinite(Number(program.duration_years)) && program.duration_years != null ? Number(program.duration_years) : null,
            description: text(program.description),
            admissionRequirements: text(program.admission_requirements),
            campusId: count(program.campus_id) || null,
          }];
        }).filter((item) => item.name)
      : [],
    campuses: count(r.campuses_count ?? (Array.isArray(r.campuses) ? r.campuses.length : 0)),
    programsCount: count(r.programs_count ?? (Array.isArray(r.programs) ? r.programs.length : 0)),
    // Private records currently hold bucket values (5 or 250 km) rather than
    // measured distances, so only public universities show one.
    distanceKm: type === "public" && distance > 0 ? distance : null,
    ofijanStudents: count(r.students_on_ofijan ?? stats.students_on_ofijan),
    reviews,
    averageRating: reviews > 0 && Number.isFinite(rating) && rating > 0 ? Math.round(rating * 10) / 10 : null,
    website: text(r.official_website ?? r.website),
    logo: resolveUniversityMediaUrl(r.logo),
    updatedAt: text(r.updated_at) || null,
  };
}

/** Pull the record array out of the API's paginated or plain response. */
export function extractUniversityRecords(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (!json || typeof json !== "object") return [];
  const obj = json as { data?: unknown; universities?: unknown };
  if (Array.isArray(obj.data)) return obj.data;
  const nested = obj.data as { data?: unknown } | null | undefined;
  if (nested && typeof nested === "object" && Array.isArray(nested.data)) return nested.data;
  if (Array.isArray(obj.universities)) return obj.universities;
  return [];
}

export function buildDirectory(json: unknown): DirectoryUniversity[] {
  const seen = new Set<string>();
  const list: DirectoryUniversity[] = [];
  for (const raw of extractUniversityRecords(json)) {
    const uni = toDirectoryUniversity(raw);
    if (!uni || seen.has(uni.slug)) continue;
    seen.add(uni.slug);
    list.push(uni);
  }
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export interface DirectoryGroup {
  id: string;
  title: string;
  universities: DirectoryUniversity[];
}

const GENERATION_LABEL: Record<Generation, string> = {
  1: "First",
  2: "Second",
  3: "Third",
  4: "Fourth",
};

export function generationLabel(generation: Generation): string {
  return `${GENERATION_LABEL[generation]} generation`;
}

/**
 * Public universities by the generation recorded for them, then public ones
 * with no generation, then private universities and colleges. Empty groups
 * are left out.
 */
export function groupDirectory(list: DirectoryUniversity[]): DirectoryGroup[] {
  const groups: DirectoryGroup[] = [];
  for (const g of [1, 2, 3, 4] as Generation[]) {
    groups.push({
      id: `generation-${g}`,
      title: `${generationLabel(g)} public universities`,
      universities: list.filter((u) => u.type === "public" && u.generation === g),
    });
  }
  groups.push({
    id: "public-other",
    title: "Other public universities",
    universities: list.filter((u) => u.type === "public" && u.generation === null),
  });
  groups.push({
    id: "private",
    title: "Private universities and colleges",
    universities: list.filter((u) => u.type === "private"),
  });
  return groups.filter((g) => g.universities.length > 0);
}

export interface DirectoryStats {
  total: number;
  public: number;
  private: number;
  withReviews: number;
}

export function directoryStats(list: DirectoryUniversity[]): DirectoryStats {
  return {
    total: list.length,
    public: list.filter((u) => u.type === "public").length,
    private: list.filter((u) => u.type === "private").length,
    withReviews: list.filter((u) => u.reviews > 0).length,
  };
}

/**
 * Only profiles with enough real, distinct information are indexable.
 * A long description remains sufficient, but profiles can also qualify with
 * multiple substantive sections or structured programme/campus data backed
 * by narrative or verified source records. Generic baseline seeder copy is
 * explicitly excluded; bare metadata never qualifies.
 */
export function isSubstantiveProfileText(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (normalized.length < MIN_INDEXABLE_DESCRIPTION) return false;

  // UniversitiesProfilesSeeder adds this generic directory boilerplate to
  // records with no institution-specific description. Length alone must not
  // make those thin profiles indexable.
  const generatedDirectoryCopy = [
    "is listed in the ofijan higher-education directory as a",
    "this page brings together the institution details currently available in the directory",
    "directory completeness note:",
  ];
  return !generatedDirectoryCopy.some((phrase) => normalized.includes(phrase));
}

export function isIndexableProfile(
  uni: Pick<
    DirectoryUniversity,
    | "description"
    | "history"
    | "mission"
    | "vision"
    | "generalNotes"
    | "campusDetails"
    | "programDetails"
    | "programsCount"
    | "campuses"
    | "profileSources"
    | "profileVerifiedAt"
  >,
): boolean {
  const narratives = [uni.description, uni.history, uni.mission, uni.vision, uni.generalNotes]
    .filter(isSubstantiveProfileText).length;
  if (isSubstantiveProfileText(uni.description) || narratives >= 2) return true;

  const detailedPrograms = Math.max(uni.programsCount, uni.programDetails.filter((program) =>
    program.name.trim().length > 0 &&
    (program.degreeLevel.trim().length > 0 || program.description.trim().length >= 40 ||
      program.admissionRequirements.trim().length >= 40),
  ).length);
  const detailedCampuses = Math.max(uni.campuses, uni.campusDetails.filter((campus) =>
    campus.name.trim().length > 0 &&
    (campus.city.trim().length > 0 || campus.address.trim().length > 0 || campus.description.trim().length >= 40),
  ).length);
  const hasVerifiedSources = Boolean(uni.profileVerifiedAt && uni.profileSources.length > 0);
  const hasNarrative = narratives >= 1;

  return (hasNarrative || hasVerifiedSources) && (detailedPrograms >= 2 || detailedCampuses >= 2);
}

/**
 * Generic copy the directory seeder writes for records without institution
 * specific content. It is not shown on the profile and never counts as
 * unique data for indexing.
 */
const GENERATED_COPY = [
  "is listed in the ofijan higher-education directory as a",
  "this page brings together the institution details currently available in the directory",
  "directory completeness note:",
  "maintain strong study groups during the freshman year",
  "registration fees and credit hour payments apply",
];

export function isGenericDirectoryText(value: string): boolean {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (!normalized) return true;
  return GENERATED_COPY.some((phrase) => normalized.includes(phrase));
}

const DEGREE_WORDS = new Set([
  "bsc", "ba", "bs", "b", "msc", "ma", "ms", "mba", "phd", "dvm", "md", "dmd", "llb",
  "bachelor", "master", "doctor", "degree", "program", "programme", "regular", "extension",
  "of", "in", "the", "and", "with", "for", "a", "an", "arts", "science", "sciences",
]);

function normalizeProgramName(value: string): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !DEGREE_WORDS.has(word))
    .join(" ");
}

export interface MatchedDepartment {
  id: string;
  name: string;
  path: string;
}

/**
 * Matches a university's recorded programme names to Exit Exam departments by
 * normalised name (degree prefixes such as "BSc in" are ignored). Only
 * programmes the backend returned are used; nothing is guessed.
 */
export function matchProgramsToDepartments(
  programNames: string[],
  departments: MatchedDepartment[],
): MatchedDepartment[] {
  const seen = new Set<string>();
  const matched: MatchedDepartment[] = [];
  for (const raw of programNames) {
    const program = normalizeProgramName(raw);
    if (program.length < 4) continue;
    for (const department of departments) {
      if (seen.has(department.id)) continue;
      const name = normalizeProgramName(department.name);
      if (name.length < 4) continue;
      if (program === name || program.includes(name) || name.includes(program)) {
        seen.add(department.id);
        matched.push(department);
      }
    }
  }
  return matched.sort((a, b) => a.name.localeCompare(b.name));
}

export function latestUpdate(list: DirectoryUniversity[]): Date | null {
  let latest = 0;
  for (const u of list) {
    const t = u.updatedAt ? Date.parse(u.updatedAt) : NaN;
    if (Number.isFinite(t) && t > latest) latest = t;
  }
  return latest > 0 ? new Date(latest) : null;
}

/** Words left out of a monogram: "University of Gondar" -> "UG", not "UOG". */
const MONOGRAM_SKIP = new Set(["of", "and", "the", "&", "for", "in"]);

/**
 * Initials used where a university has no logo: "Bahir Dar University" ->
 * "BDU", "Addis Ababa Science and Technology University" -> "AASTU". Names
 * that would give more than five letters use the first three.
 */
export function universityMonogram(name: string): string {
  const letters = String(name ?? "")
    .replace(/[^\p{L}\p{N}\s&]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !MONOGRAM_SKIP.has(w.toLowerCase()))
    .map((w) => w.charAt(0).toUpperCase());
  if (letters.length === 0) return "?";
  return (letters.length > 5 ? letters.slice(0, 3) : letters).join("");
}

export interface DistanceFacts {
  /** Universities with a recorded distance. */
  counted: number;
  nearest: DirectoryUniversity | null;
  farthest: DirectoryUniversity | null;
  /** Median recorded distance, km. */
  median: number | null;
  /** Recorded distances above 500 km. */
  over500: number;
}

/** Facts about distance from Addis Ababa, from recorded distances only. */
export function distanceFacts(list: DirectoryUniversity[]): DistanceFacts {
  const withDistance = list
    .filter((u) => u.distanceKm != null)
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0) || a.name.localeCompare(b.name));
  const n = withDistance.length;
  if (n === 0) return { counted: 0, nearest: null, farthest: null, median: null, over500: 0 };
  const mid = Math.floor(n / 2);
  const median =
    n % 2 === 1
      ? withDistance[mid].distanceKm!
      : Math.round((withDistance[mid - 1].distanceKm! + withDistance[mid].distanceKm!) / 2);
  return {
    counted: n,
    nearest: withDistance[0],
    farthest: withDistance[n - 1],
    median,
    over500: withDistance.filter((u) => (u.distanceKm ?? 0) > 500).length,
  };
}

export interface DirectoryFaq {
  question: string;
  answer: string;
}

/** Visible FAQ text; the FAQPage structured data uses exactly these strings. */
export function directoryFaqs(
  stats: DirectoryStats,
  firstGeneration: string[],
  distance?: DistanceFacts,
): DirectoryFaq[] {
  const faqs: DirectoryFaq[] = [];
  if (stats.total > 0) {
    faqs.push({
      question: "How many universities are listed on Ofijan?",
      answer: `Ofijan lists ${stats.total} Ethiopian higher education institutions: ${stats.public} public universities and ${stats.private} private universities and colleges. Each listed institution has an individual profile. The details available vary by institution; some profiles include campus information, academic programmes, contact details or student reviews.`,
    });
  }
  faqs.push({
    question: "What does first, second, third or fourth generation university mean?",
    answer:
      "Ethiopia opened its public universities in several waves, and each university is often called by the wave it belongs to. First generation universities are the oldest" +
      (firstGeneration.length > 0 ? `, such as ${firstGeneration.slice(0, 4).join(", ")}` : "") +
      ". Later generations were opened afterwards. Ofijan shows the generation recorded for each public university.",
  });
  if (distance && distance.counted > 0 && distance.nearest && distance.farthest) {
    const publicFar = distance.farthest;
    faqs.push({
      question: "How far are Ethiopian public universities from Addis Ababa?",
      answer:
        `Of the ${distance.counted} public universities with a recorded distance on Ofijan, the median is about ${distance.median} km from Addis Ababa by road. ` +
        `${publicFar.name} is the farthest (${publicFar.distanceKm} km)` +
        (distance.over500 > 0 ? `, and ${distance.over500} are more than 500 km away` : "") +
        `. Each university's page shows its own recorded distance.`,
    });
  }
  faqs.push({
    question: "Is the exit exam different at each university?",
    answer:
      "No. The University Exit Exam is a national exam set by the Ministry of Education for each department, so students in the same department prepare for the same exam whichever university they attend. Ofijan's exit exam practice is organised by department for that reason.",
  });
  faqs.push({
    question: "Can I review my university on Ofijan?",
    answer:
      "Yes. Signed-in students can rate their university and write a review on its page. Reviews are students' own opinions, not official information from the university.",
  });
  faqs.push({
    question: "Does Ofijan publish exit exam results for each university?",
    answer:
      "No. Ofijan does not publish pass rates or rankings for universities. Exit exam results come from the Ministry of Education and from each university.",
  });
  return faqs;
}

/**
 * The small record the interactive directory needs, in the backend's own
 * field names so the browser-side normaliser reads it like an API record.
 */
export function toExplorerRecord(uni: DirectoryUniversity) {
  return {
    id: uni.id,
    name_en: uni.name,
    name_am: uni.nameAm || null,
    slug: uni.slug,
    institution_type: uni.type === "private" ? "Private" : "Public",
    generation: uni.generation == null ? null : String(uni.generation),
    city: uni.city || null,
    region: uni.region || null,
    logo: uni.logo || null,
    campuses_count: uni.campuses,
    programs_count: uni.programsCount,
    distance_from_aa_km: uni.distanceKm,
    students_on_ofijan: uni.ofijanStudents,
    total_reviews: uni.reviews,
    average_rating: uni.averageRating,
  };
}

export type ExplorerRecord = ReturnType<typeof toExplorerRecord>;
