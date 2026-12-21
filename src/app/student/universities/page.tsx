import type { Metadata } from "next";
import JsonLd from "@/components/SEO/JsonLd";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from "@shared/lib/seo";
import UniversityListPage from "@apps/universities/pages/UniversityListPage";
import UniversityDirectoryHeroRedesigned from "@apps/universities/components/UniversityDirectoryHeroRedesigned";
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

const TITLE = "Universities in Ethiopia: Public & Private Directory";

export async function generateMetadata(): Promise<Metadata> {
  const list = await getUniversityDirectoryServer();
  const stats = directoryStats(list);
  const description =
    stats.total > 0
      ? `Explore ${stats.total} universities and colleges in Ethiopia, including ${stats.public} public and ${stats.private} private institutions. Search by name, type and generation.`
      : "Explore a directory of public and private universities in Ethiopia. Search institutions by name, type and public-university generation.";
  return buildPageMetadata({
    title: TITLE,
    description,
    path: UNIVERSITIES_PATH,
    keywords: [
      "universities in Ethiopia",
      "list of universities in Ethiopia",
      "Ethiopian university directory",
      "public universities in Ethiopia",
      "private universities in Ethiopia",
      "universities and colleges in Ethiopia",
      "Ethiopian universities by generation",
      "first generation universities in Ethiopia",
      "second generation universities in Ethiopia",
      "third generation universities in Ethiopia",
      "fourth generation universities in Ethiopia",
      "በኢትዮጵያ ያሉ ዩኒቨርሲቲዎች",
      "የኢትዮጵያ ዩኒቨርሲቲዎች ዝርዝር",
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

  // The directory as a list of university entities: name, Amharic name and
  // the Ofijan page. Kept lean (no descriptions or addresses, which the
  // backend mostly leaves empty). Websites are left out until they are
  // checked: many recorded ones are guessed from the name, not the real domain.

  const collection =
    list.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${absoluteUrl(UNIVERSITIES_PATH)}#page`,
          name: TITLE,
          description: "A searchable directory of public and private universities and colleges in Ethiopia, including public-university generation and recorded institution details.",
          url: absoluteUrl(UNIVERSITIES_PATH),
          inLanguage: ["en", "am"],
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
          about: {
            "@type": "Thing",
            name: "Higher education institutions in Ethiopia",
            description: "Public and private universities and colleges in Ethiopia.",
          },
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
        <UniversityDirectoryHeroRedesigned stats={stats} groups={groups} distance={distance} updatedAt={updated} />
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
