import { Metadata } from "next";
import JsonLd from "@/components/SEO/JsonLd";
import { SITE_URL, absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";
import { ABOUT_INTRO, OFFICIAL_CHANNELS, SUPPORT_EMAIL } from "@shared/lib/aboutContent";
import { teamMembers } from "@shared/lib/teamData";
import AboutPage from "@shared/pages/AboutPage";

const TITLE = "About Ofijan | Ethiopian Educational Technology Company";
const DESCRIPTION =
  "Discover Ofijan, an Ethiopian educational technology company building Ofijan Exams for Exit Exam and GAT preparation, and tools for students and educational institutions.";

export const metadata: Metadata = buildPageMetadata({
  title: TITLE,
  absoluteTitle: true,
  description: DESCRIPTION,
  path: "/about",
});

/**
 * AboutPage plus the leadership and location for the site-wide organization
 * node (same @id as the one in the root layout, so search engines merge them).
 * Only verified facts: names, roles, photos, LinkedIn profiles, city, email.
 */
function aboutStructuredData() {
  const orgId = `${SITE_URL}/#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${absoluteUrl("/about")}#webpage`,
        url: absoluteUrl("/about"),
        name: TITLE,
        description: DESCRIPTION,
        inLanguage: "en-ET",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": orgId },
        mainEntity: { "@id": orgId },
      },
      {
        "@type": "EducationalOrganization",
        "@id": orgId,
        name: "Ofijan",
        url: SITE_URL,
        description: ABOUT_INTRO,
        email: SUPPORT_EMAIL,
        address: { "@type": "PostalAddress", addressLocality: "Addis Ababa", addressCountry: "ET" },
        sameAs: OFFICIAL_CHANNELS.filter((c) => c.href.startsWith("http") && !c.href.startsWith(SITE_URL)).map(
          (c) => c.href,
        ),
        employee: teamMembers.map((m) => ({
          "@type": "Person",
          name: m.name,
          jobTitle: m.role,
          image: absoluteUrl(m.photo),
          sameAs: [m.linkedin],
          worksFor: { "@id": orgId },
        })),
        brand: { "@type": "Brand", name: "Ofijan Exams", slogan: "Your Exam Companion" },
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "About Ofijan", path: "/about" },
      ]),
    ],
  };
}

export default function About() {
  return (
    <>
      <JsonLd data={aboutStructuredData()} />
      <AboutPage />
    </>
  );
}
