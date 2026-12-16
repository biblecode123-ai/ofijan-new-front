import type { Metadata } from "next";
import JsonLd from "@/components/SEO/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from "@shared/lib/seo";
import UniversityListPage from "@apps/universities/pages/UniversityListPage";
import StudentLayout from "@shared/components/StudentLayout";
import {
  UniversityDirectoryHero,
  UniversityExamPrepLinks,
  UniversityFaqSection,
  UniversityGenerationIndex,
} from "@apps/universities/components/UniversityDirectorySections";
import {
  UNIVERSITIES_PATH,
  directoryFaqs,
  directoryStats,
  groupDirectory,
  toExplorerRecord,
} from "@apps/universities/lib/universityDirectory";
import { getUniversityDirectoryServer } from "@apps/universities/lib/universityServer";

/** University records change rarely; refresh the rendered list hourly. */
export const revalidate = 3600;

const TITLE = "Universities in Ethiopia: Public and Private List";

export async function generateMetadata(): Promise<Metadata> {
  const list = await getUniversityDirectoryServer();
  const stats = directoryStats(list);
  const description =
    stats.total > 0
      ? `List of ${stats.total} universities and colleges in Ethiopia: ${stats.public} public ${stats.public === 1 ? 'university' : 'universities'} by generation (first to fourth) and ${stats.private} private ${stats.private === 1 ? 'institution' : 'institutions'}, with campuses and student reviews.`
      : "List of universities in Ethiopia: public universities by generation (first to fourth) and private universities and colleges, with campuses and student reviews.";
  return buildPageMetadata({
    title: TITLE,
    description,
    path: UNIVERSITIES_PATH,
    keywords: [
      "list of universities in Ethiopia",
      "Ethiopian universities",
      "Ethiopian universities generation list",
      "public universities in Ethiopia",
      "private universities in Ethiopia",
      "first generation universities in Ethiopia",
    ],
  });
}

export default async function UniversitiesRoute() {
  const list = await getUniversityDirectoryServer();
  const stats = directoryStats(list);
  const groups = groupDirectory(list);
  const firstGeneration = list.filter((u) => u.generation === 1).map((u) => u.name);
  const faqs = directoryFaqs(stats, firstGeneration);

  // No ItemList here: every university is already a plain link in the HTML
  // (the generation index below) and its data goes to the explorer, so a
  // third copy of the whole list in JSON-LD only made the page heavier.
  const structuredData = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Universities", path: UNIVERSITIES_PATH },
    ]),
    faqJsonLd(faqs),
  ];

  return (
    <StudentLayout>
      <JsonLd data={structuredData} />
      <div className="min-h-screen bg-gray-50">
        <UniversityDirectoryHero stats={stats} groups={groups} />
        <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <UniversityListPage initialRecords={list.map(toExplorerRecord)} />
          <UniversityGenerationIndex groups={groups} />
          <UniversityExamPrepLinks />
          <UniversityFaqSection faqs={faqs} />
        </div>
      </div>
    </StudentLayout>
  );
}
