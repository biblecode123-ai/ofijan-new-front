import type { Metadata } from "next";
import JsonLd from "@/components/SEO/JsonLd";
import StudentLayout from "@shared/components/StudentLayout";
import UniversityTypeDirectoryPage from "@apps/universities/components/UniversityTypeDirectoryPage";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";
import { UNIVERSITIES_PATH } from "@apps/universities/lib/universityDirectory";
import { getUniversityDirectoryServer } from "@apps/universities/lib/universityServer";

const PATH = `${UNIVERSITIES_PATH}/private`;
const TITLE = "Private Universities in Ethiopia: Directory";

export async function generateMetadata(): Promise<Metadata> {
  const institutions = (await getUniversityDirectoryServer()).filter((uni) => uni.type === "private");
  return buildPageMetadata({
    title: TITLE,
    description: institutions.length
      ? `Explore ${institutions.length} private universities and colleges in Ethiopia. Browse institution names, recorded locations and Ofijan profiles.`
      : "Browse the Ofijan directory of private universities and colleges in Ethiopia, with institution profiles and recorded details.",
    path: PATH,
    noIndex: institutions.length === 0,
    keywords: [
      "private universities in Ethiopia",
      "list of private universities in Ethiopia",
      "private colleges in Ethiopia",
      "private higher education institutions Ethiopia",
      "Ethiopian private university directory",
      "የግል ዩኒቨርሲቲዎች",
    ],
  });
}

export default async function PrivateUniversitiesRoute() {
  const institutions = (await getUniversityDirectoryServer()).filter((uni) => uni.type === "private");
  const data = institutions.length
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": `${absoluteUrl(PATH)}#page`,
        name: TITLE,
        description: `Directory of ${institutions.length} private universities and colleges in Ethiopia.`,
        url: absoluteUrl(PATH),
        inLanguage: ["en", "am"],
        isPartOf: { "@type": "WebSite", name: "Ofijan", url: absoluteUrl("/") },
        mainEntity: {
          "@type": "ItemList",
          name: "Private universities and colleges in Ethiopia",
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
        { name: "Private universities", path: PATH },
      ])]} />}
      <UniversityTypeDirectoryPage
        title="Private universities and colleges in Ethiopia"
        intro="Browse private universities and colleges in Ethiopia in one directory. Check the institution's recorded location and open its Ofijan profile for available information. Confirm accreditation, programmes, fees and admissions directly with the institution."
        institutions={institutions}
        kind="private"
      />
    </StudentLayout>
  );
}
