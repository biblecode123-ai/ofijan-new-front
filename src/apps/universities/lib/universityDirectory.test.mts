import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildDirectory,
  directoryFaqs,
  directoryStats,
  groupDirectory,
  isIndexableProfile,
  latestUpdate,
  slugifyUniversityName,
  toDirectoryUniversity,
  toExplorerRecord,
  universityMonogram,
  distanceFacts,
  resolveUniversityMediaUrl,
} from "./universityDirectory.ts";

// Shape of /api/v1/universities records (UniversityResource), trimmed.
const api = {
  data: [
    { id: 231, name_en: "Adama Science and Technology University", slug: "adama-science-and-technology-university", institution_type: "Public", generation: "1", city: "Adama", region: "Oromia", description: "x".repeat(255), campuses_count: 1, reviews_count: 3, average_rating: "4.3333", updated_at: "2026-11-02T10:00:00Z" },
    { id: 229, name_en: "Addis Ababa University", slug: "addis-ababa-university", institution_type: "Public", generation: "1", campuses_count: 8, reviews_count: 0, average_rating: null },
    { id: 246, name_en: "Mekdela Amba University", slug: "mekdela-amba-university", institution_type: "Public", generation: "4", campuses_count: 2, reviews_count: 3, average_rating: 4.6667, updated_at: "2026-12-01T08:00:00Z" },
    { id: 279, name_en: "BITS College", slug: "bits-college", institution_type: "Private", generation: null, campuses_count: 2, reviews_count: 2, average_rating: 4 },
    { id: 999, name_en: "Hidden University", slug: "hidden", institution_type: "Public", is_published: false },
    { id: 300, name_en: "Blue Nile College", institution_type: "Private" },
    { id: 301, name_en: "Blue Nile College", slug: "blue-nile-college", institution_type: "Private" },
    { id: null, name_en: "No id" },
  ],
  meta: { total: 8 },
};

test("builds a sorted, de-duplicated directory of published universities", () => {
  const list = buildDirectory(api);
  assert.deepEqual(
    list.map((u) => u.slug),
    ["adama-science-and-technology-university", "addis-ababa-university", "bits-college", "blue-nile-college", "mekdela-amba-university"]
  );
  const astu = list[0];
  assert.equal(astu.path, "/student/universities/adama-science-and-technology-university");
  assert.equal(astu.generation, 1);
  assert.equal(astu.averageRating, 4.3);
  assert.equal(astu.reviews, 3);
  // No reviews means no rating, not a zero rating.
  assert.equal(list[1].averageRating, null);
  // Private institutions never carry a generation.
  assert.equal(list.find((u) => u.slug === "bits-college")!.generation, null);
});

test("groups public universities by generation, then private ones", () => {
  const groups = groupDirectory(buildDirectory(api));
  assert.deepEqual(groups.map((g) => g.id), ["generation-1", "generation-4", "private"]);
  assert.equal(groups[0].title, "First generation public universities");
  assert.equal(groups[0].universities.length, 2);
});

test("stats and FAQ use real counts only", () => {
  const list = buildDirectory(api);
  const stats = directoryStats(list);
  assert.deepEqual(stats, { total: 5, public: 3, private: 2, withReviews: 3 });
  const faqs = directoryFaqs(stats, ["Addis Ababa University"]);
  assert.match(faqs[0].answer, /lists 5 Ethiopian higher education institutions: 3 public universities and 2 private/);
  assert.match(faqs[1].answer, /such as Addis Ababa University\./);
  assert.match(faqs[0].answer, /details available vary by institution/);
  assert.doesNotMatch(faqs[0].answer, /Each one has its own page with its campuses and reviews/);
  assert.ok(faqs.some((f) => /does not publish pass rates/.test(f.answer)));
  // With no data, the count question is left out rather than saying "0".
  assert.ok(!directoryFaqs(directoryStats([]), []).some((f) => /How many/.test(f.question)));
});

test("indexability requires substantive profile content, not just a name or metadata", () => {
  const list = buildDirectory(api);
  assert.deepEqual(list.filter(isIndexableProfile).map((u) => u.slug), ["adama-science-and-technology-university"]);

  const thin = toDirectoryUniversity({
    id: 1, name_en: "Thin University", institution_type: "Public", city: "Adama",
    campuses_count: 4, logo: "/logo.svg",
  })!;
  assert.equal(isIndexableProfile(thin), false);

  // The backend's UniversitiesProfilesSeeder adds long generic directory copy
  // and a generic completeness note. Length must not make that profile indexable.
  const generatedBaseline = toDirectoryUniversity({
    id: 5,
    name_en: "Baseline University",
    institution_type: "Public",
    description: "Baseline University is listed in the Ofijan higher-education directory as a public institution in Ethiopia. This page brings together the institution details currently available in the directory, including its location, contact channels, campus information and academic programs where those records have been supplied. Program availability, admission requirements, tuition fees, application dates and accreditation status can change; applicants should confirm these details directly with the institution before applying.",
    general_notes: "Directory completeness note: this profile is generated from the institution record currently held by Ofijan. Fields not independently verified from an official institutional source are intentionally not guessed. Contact the institution to confirm current programs, admission requirements, tuition, application deadlines and accreditation.",
    campuses_count: 3,
    programs_count: 12,
    profile_sources: [
      { label: "Ethiopian Ministry of Education — university directory", url: "https://moe.gov.et/about/sector-institutions/universities" },
      { label: "Ofijan institution record", url: "https://ofijan.com/student/universities/baseline-university" },
    ],
  })!;
  assert.equal(isIndexableProfile(generatedBaseline), false);

  const structured = toDirectoryUniversity({
    id: 2, name_en: "Structured University", institution_type: "Public", history: "A".repeat(100),
    programs: [
      { id: 1, name: "Computer Science", degree_level: "Bachelor" },
      { id: 2, name: "Information Technology", degree_level: "Bachelor" },
    ],
    campuses: [
      { id: 1, name: "Main Campus", city: "Adama" },
      { id: 2, name: "Technology Campus", city: "Adama" },
    ],
  })!;
  assert.equal(isIndexableProfile(structured), true);

  // The directory API sends counts, not nested programme/campus records.
  // Those counts allow the sitemap to apply the same quality rule as detail pages.
  const directoryCounts = toDirectoryUniversity({
    id: 4, name_en: "Directory Counts University", institution_type: "Public",
    history: "A".repeat(100), campuses_count: 2, programs_count: 3,
  })!;
  assert.equal(directoryCounts.programsCount, 3);
  assert.equal(isIndexableProfile(directoryCounts), true);

  const verified = toDirectoryUniversity({
    id: 3, name_en: "Verified University", institution_type: "Public",
    profile_verified_at: "2026-12-24T00:00:00Z",
    profile_sources: [{ label: "Official profile", url: "https://example.edu.et/about" }],
    programs: [
      { id: 1, name: "Accounting", description: "A".repeat(50) },
      { id: 2, name: "Economics", degree_level: "Bachelor" },
    ],
  })!;
  assert.equal(isIndexableProfile(verified), true);
  assert.equal(latestUpdate(list)?.toISOString(), "2026-12-01T08:00:00.000Z");
});

test("explorer records keep the backend's field names", () => {
  const uni = toDirectoryUniversity(api.data[3])!;
  assert.deepEqual(toExplorerRecord(uni), {
    id: "279",
    name_en: "BITS College",
    name_am: null,
    slug: "bits-college",
    institution_type: "Private",
    generation: null,
    city: null,
    region: null,
    logo: null,
    campuses_count: 2,
    programs_count: 0,
    distance_from_aa_km: null,
    students_on_ofijan: 0,
    total_reviews: 2,
    average_rating: 4,
  });
});

test("Amharic name, distance from Addis and Ofijan students come through", () => {
  const uni = toDirectoryUniversity({
    id: 7,
    name_en: "Bahir Dar University",
    name_am: "ባሕር ዳር ዩኒቨርሲቲ",
    institution_type: "Public",
    generation: "1",
    distance_from_aa_km: 565,
    statistics: { students_on_ofijan: 31 },
  })!;
  assert.equal(uni.nameAm, "ባሕር ዳር ዩኒቨርሲቲ");
  assert.equal(uni.distanceKm, 565);
  assert.equal(uni.ofijanStudents, 31);
  // Same name in both fields, zero or missing distance: treated as not recorded.
  const bare = toDirectoryUniversity({ id: 8, name_en: "X College", name_am: "X College", distance_from_aa_km: 0 })!;
  assert.equal(bare.nameAm, "");
  assert.equal(bare.distanceKm, null);
});

test("slugify matches the backend's slug style", () => {
  assert.equal(slugifyUniversityName("Addis Ababa Science & Technology University"), "addis-ababa-science-and-technology-university");
  assert.equal(slugifyUniversityName("St. Mary's University"), "st-marys-university");
});

test("monogram uses initials, skipping small words", () => {
  assert.equal(universityMonogram("Bahir Dar University"), "BDU");
  assert.equal(universityMonogram("Addis Ababa Science and Technology University"), "AASTU");
  assert.equal(universityMonogram("University of Gondar"), "UG");
  assert.equal(universityMonogram("Adama General Hospital & Medical College"), "AGHMC");
  assert.equal(universityMonogram("Ethiopian Institute of Textile and Fashion Technology College"), "EIT");
});

test("distance facts use recorded distances only", () => {
  const mk = (id: number, name: string, km: number) =>
    toDirectoryUniversity({ id, name_en: name, institution_type: "Public", distance_from_aa_km: km })!;
  const list = [mk(1, "Near", 10), mk(2, "Mid", 300), mk(3, "Far", 900), toDirectoryUniversity({ id: 4, name_en: "Unknown" })!];
  const f = distanceFacts(list);
  assert.equal(f.counted, 3);
  assert.equal(f.nearest?.name, "Near");
  assert.equal(f.farthest?.name, "Far");
  assert.equal(f.median, 300);
  assert.equal(f.over500, 1);
  const faqs = directoryFaqs(directoryStats(list), [], f);
  assert.ok(faqs.some((q) => /median is about 300 km/.test(q.answer) && /Far is the farthest \(900 km\)/.test(q.answer)));
  assert.equal(distanceFacts([]).median, null);
});

test("private colleges show no distance (their recorded values are placeholders)", () => {
  const priv = toDirectoryUniversity({ id: 9, name_en: "Lucy College", institution_type: "Private", distance_from_aa_km: 250 })!;
  assert.equal(priv.distanceKm, null);
});


test("maps institution sources, campuses and academic programs into SEO profile data", () => {
  const uni = toDirectoryUniversity({
    id: 54,
    name_en: "Adama General Hospital & Medical College",
    slug: "adama-general-hospital-medical-college",
    institution_type: "Private",
    city: "Adama",
    region: "Oromia",
    short_name: "AGHMC",
    cover_image: "/storage/universities/banners/adama-general-hospital-medical-college.svg",
    profile_verified_at: "2026-12-24T00:00:00Z",
    profile_sources: [{ label: "Official website", url: "https://example.edu.et/about", supports: ["mission"] }, { label: "Unsafe URL", url: "javascript:alert(1)" }],
    campuses: [{ id: 1, name: "Main Campus", city: "Adama", address: "Adama", map_url: "https://maps.example/1" }],
    programs: [{ id: 2, name: "Medicine", degree_level: "Bachelor", duration_years: 6, description: "Medical education", admission_requirements: "See official registrar", campus_id: 1 }],
  })!;
  assert.equal(uni.shortName, "AGHMC");
  assert.equal(uni.coverImage, "https://2019api.ofijan.com/storage/universities/banners/adama-general-hospital-medical-college.svg");
  assert.equal(uni.profileSources.length, 1);
  assert.equal(uni.campusDetails[0].name, "Main Campus");
  assert.equal(uni.programDetails[0].name, "Medicine");
  assert.equal(uni.programDetails[0].durationYears, 6);
});


test("resolves legacy frontend-host university storage URLs to Laravel", () => {
  const path = "/storage/universities/logos/example.svg";
  assert.equal(resolveUniversityMediaUrl(`https://ofijan.com${path}`), `https://2019api.ofijan.com${path}`);
  assert.equal(resolveUniversityMediaUrl(`https://www.ofijan.com${path}`), `https://2019api.ofijan.com${path}`);
  assert.equal(resolveUniversityMediaUrl(path), `https://2019api.ofijan.com${path}`);
  assert.equal(resolveUniversityMediaUrl(`https://2019api.ofijan.com${path}`), `https://2019api.ofijan.com${path}`);
  assert.equal(resolveUniversityMediaUrl("https://images.unsplash.com/photo-123"), "https://images.unsplash.com/photo-123");
});
