import type { Metadata } from "next";
import JsonLd from "@/components/SEO/JsonLd";
import StudentLayout from "@shared/components/StudentLayout";
import UniversityTypeDirectoryPage from "@apps/universities/components/UniversityTypeDirectoryPage";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";
import { directoryStats, UNIVERSITIES_PATH } from "@apps/universities/lib/universityDirectory";
import { getUniversityDirectoryServer } from "@apps/universities/lib/universityServer";

const PATH = `${UNIVERSITIES_PATH}/public`;
const TITLE = "Public Universities in Ethiopia: Complete Directory";

export async function generateMetadata(): Promise<Metadata> {
  const list = (await getUniversityDirectoryServer()).filter((uni) => uni.type === "public");
  const stats = directoryStats(list);
  return buildPageMetadata({
    title: TITLE,
    description: stats.total
      ? `Explore ${stats.total} public universities in Ethiopia. Browse institutions by name, region and recorded university generation, with links to Ofijan profiles.`
      : "Browse the Ofijan directory of public universities in Ethiopia, including institution profiles and recorded university generation.",
    path: PATH,
    noIndex: stats.total === 0,
    keywords: [
      "public universities in Ethiopia",
      "list of public universities in Ethiopia",
      "government universities in Ethiopia",
      "Ethiopian public university directory",
      "first generation public universities in Ethiopia",
      "second generation public universities in Ethiopia",
      "third generation public universities in Ethiopia",
      "fourth generation public universities in Ethiopia",
      "የመንግስት ዩኒቨርሲቲዎች",
    ],
  });
}

export default async function PublicUniversitiesRoute() {
  const institutions = (await getUniversityDirectoryServer()).filter((uni) => uni.type === "public");
  const data = institutions.length
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": `${absoluteUrl(PATH)}#page`,
        name: TITLE,
        description: `Directory of ${institutions.length} public universities in Ethiopia.`,
        url: absoluteUrl(PATH),
        inLanguage: ["en", "am"],
        isPartOf: { "@type": "WebSite", name: "Ofijan", url: absoluteUrl("/") },
        mainEntity: {
          "@type": "ItemList",
          name: "Public universities in Ethiopia",
          numberOfItems: institutions.length,
          itemListElement: institutions.map((uni, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: { "@type": "CollegeOrUniversity", name: uni.name, url: absoluteUrl(uni.path) },
          })),
        },
      }
    : null;

  return (
    <StudentLayout>
      {data && <JsonLd data={[data, breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Universities", path: UNIVERSITIES_PATH },
        { name: "Public universities", path: PATH },
      ])]} />}
      <UniversityTypeDirectoryPage
        title="Public universities in Ethiopia"
        intro="Explore public universities across Ethiopia in one searchable directory. Review institution names, recorded locations and public-university generations, then open an Ofijan profile for available details."
        institutions={institutions}
        kind="public"
      />
    </StudentLayout>
  );
}
