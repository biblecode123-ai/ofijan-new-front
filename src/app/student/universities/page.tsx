import type { Metadata } from "next";
import JsonLd from "@/components/SEO/JsonLd";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from "@shared/lib/seo";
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
  distanceFacts,
  groupDirectory,
  latestUpdate,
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
      ? `List of ${stats.total} universities and colleges in Ethiopia: ${stats.public} public ${stats.public === 1 ? 'university' : 'universities'} by generation (first to fourth) and ${stats.private} private ${stats.private === 1 ? 'institution' : 'institutions'}, with Amharic names, distance from Addis Ababa, campuses and student reviews.`
      : "List of universities in Ethiopia: public universities by generation (first to fourth) and private universities and colleges, with campuses and student reviews.";
  return buildPageMetadata({
    title: TITLE,
    description,
    path: UNIVERSITIES_PATH,
    keywords: [
      "list of universities in Ethiopia",
      "universities in Ethiopia distance from Addis Ababa",
      "በኢትዮጵያ ያሉ ዩኒቨርሲቲዎች",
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
  const distance = distanceFacts(list);
  const faqs = directoryFaqs(stats, firstGeneration, distance);
  const updated = latestUpdate(list);

  // The directory as a list of university entities: name, Amharic name, the
  // Ofijan page and the official website. Kept lean (no descriptions or
  // addresses, which the backend mostly leaves empty) so the page stays light.
  const collection =
    list.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${absoluteUrl(UNIVERSITIES_PATH)}#page`,
          name: TITLE,
          url: absoluteUrl(UNIVERSITIES_PATH),
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
          ...(updated ? { dateModified: updated.toISOString() } : {}),
          mainEntity: {
            "@type": "ItemList",
            name: "Universities and colleges in Ethiopia",
            numberOfItems: list.length,
            itemListElement: list.map((u, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "CollegeOrUniversity",
                name: u.name,
                ...(u.nameAm ? { alternateName: u.nameAm } : {}),
                url: absoluteUrl(u.path),
                ...(u.website ? { sameAs: u.website } : {}),
              },
            })),
          },
        }
      : null;

  const structuredData = [
    ...(collection ? [collection] : []),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Universities", path: UNIVERSITIES_PATH },
    ]),
    faqJsonLd(faqs),
  ];

  return (
    <StudentLayout>
      <JsonLd data={structuredData} />
      <div className="min-h-screen bg-white">
        <UniversityDirectoryHero stats={stats} groups={groups} list={list} distance={distance} />
        <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <UniversityListPage initialRecords={list.map(toExplorerRecord)} />
          <UniversityGenerationIndex groups={groups} />
          <UniversityExamPrepLinks />
          <UniversityFaqSection faqs={faqs} />
        </div>
      </div>
    </StudentLayout>
  );
}
