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
  assert.ok(faqs.some((f) => /does not publish pass rates/.test(f.answer)));
  // With no data, the count question is left out rather than saying "0".
  assert.ok(!directoryFaqs(directoryStats([]), []).some((f) => /How many/.test(f.question)));
});

test("only profiles with a real description are indexable", () => {
  const list = buildDirectory(api);
  assert.deepEqual(list.filter(isIndexableProfile).map((u) => u.slug), ["adama-science-and-technology-university"]);
  assert.equal(latestUpdate(list)?.toISOString(), "2026-12-01T08:00:00.000Z");
});

test("explorer records keep the backend's field names", () => {
  const uni = toDirectoryUniversity(api.data[3])!;
  assert.deepEqual(toExplorerRecord(uni), {
    id: "279",
    name_en: "BITS College",
    slug: "bits-college",
    institution_type: "Private",
    generation: null,
    city: null,
    region: null,
    logo: null,
    campuses_count: 2,
    total_reviews: 2,
    average_rating: 4,
  });
});

test("slugify matches the backend's slug style", () => {
  assert.equal(slugifyUniversityName("Addis Ababa Science & Technology University"), "addis-ababa-science-and-technology-university");
  assert.equal(slugifyUniversityName("St. Mary's University"), "st-marys-university");
});
