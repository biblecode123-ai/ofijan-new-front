import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ExitExamHub from "@apps/exams/components/ExitExamHub";
import { ExitExamAtAGlance, PassMarkGrid } from "@apps/exams/components/ExitExamGlance";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import JsonLd from "@/components/SEO/JsonLd";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { EXIT_EXAM_PASS_MARK } from "@shared/lib/exitExamDepartments";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import { SITE_NAME, absoluteUrl, buildPageMetadata } from "@shared/lib/seo";

const seo = getCategorySeo("exit-exam");

/** Department exam counts change when encoders publish; refresh hourly. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const departments = (await getExitExamIndex()).filter((d) => d.examsCount > 0);
  const totalExams = departments.reduce((sum, d) => sum + d.examsCount, 0);
  // With live counts the description says what is actually on the page.
  const description =
    departments.length > 0
      ? `Ethiopian university exit exam questions and answers for ${departments.length} departments: ${totalExams.toLocaleString("en-US")} past and model exams with explanations and timed mock tests. Pass mark ${EXIT_EXAM_PASS_MARK}%.`
      : seo.description;
  return buildPageMetadata({
    title: seo.title,
    description,
    path: categoryPath(seo),
    keywords: [
      "exit exam Ethiopia",
      "exit exam questions and answers",
      "exit exam by department",
      "Ethiopian university exit exam",
      "model exit exam",
      "exit exam past papers",
      "የመውጫ ፈተና",
    ],
  });
}

export default async function ExamsExitExamPage() {
  // The full index (so slugs match every other page), then only departments
  // with at least one published exam.
  const departments = (await getExitExamIndex()).filter((d) => d.examsCount > 0);
  const totalExams = departments.reduce((sum, d) => sum + d.examsCount, 0);
  const path = categoryPath(seo);

  // The hub as a collection of department pages. Names and addresses only,
  // so it stays small; breadcrumb and FAQ come from CategorySeoSection.
  const structuredData =
    departments.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${absoluteUrl(path)}#page`,
          name: seo.title,
          url: absoluteUrl(path),
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
          about: {
            "@type": "Thing",
            name: "Ethiopian University Exit Exam",
            alternateName: ["Exit exam Ethiopia", "የዩኒቨርሲቲ መውጫ ፈተና"],
          },
          mainEntity: {
            "@type": "ItemList",
            name: "Exit exam practice by department",
            numberOfItems: departments.length,
            itemListElement: departments.map((d, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: `${d.name} exit exam`,
              url: absoluteUrl(d.path),
            })),
          },
        }
      : null;

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}

      <section className="bg-primary text-white">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-sm text-white/70">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-white">Home</Link>
              </li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li>
                <Link href="/exams" className="hover:text-white">Exams</Link>
              </li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li aria-current="page" className="font-medium text-white">{seo.name}</li>
            </ol>
          </nav>

          <div className="mt-8 grid items-center gap-10 lg:mt-10 lg:grid-cols-[1fr_auto] lg:gap-16">
            <div className="max-w-2xl">
              <h1 className="font-display text-[2rem] font-extrabold leading-[1.1] sm:text-5xl">
                Exit exam questions and answers, by department
              </h1>
              <p lang="am" className="mt-3 text-lg text-white/80">
                የዩኒቨርሲቲ መውጫ ፈተና ጥያቄዎችና መልሶች
              </p>
              <p className="mt-5 text-base leading-relaxed text-white/85 sm:text-lg">
                Every department sits its own national exit exam. Pick yours to practise its past and model exams
                with answers and explanations, in study mode or as a timed test.
              </p>

              {departments.length > 0 && (
                <p className="mt-5 text-sm text-white/75">
                  <strong className="font-semibold text-white">{departments.length}</strong> departments,{" "}
                  <strong className="font-semibold text-white">{totalExams.toLocaleString("en-US")}</strong> practice
                  exams, updated as new papers are added.
                </p>
              )}

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#departments"
                  className="inline-flex items-center rounded-xl bg-white px-5 py-3 text-sm font-bold text-primary-dark shadow-sm transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                >
                  Find your department
                </a>
                <Link
                  href="/blueprint"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  See exam blueprints
                </Link>
              </div>
            </div>

            <PassMarkGrid />
          </div>
        </div>
      </section>

      <TitleSponsor page="exit_exam" className="pt-6" />

      <ExitExamAtAGlance counts={{ departments: departments.length, exams: totalExams }} />

      <SponsorSlot placement="exit_exam_banner" category="exit-exam" className="py-6" />

      <ExitExamHub initialDepartments={departments} />

      <CategorySeoSection seo={seo} hub />
    </>
  );
}
