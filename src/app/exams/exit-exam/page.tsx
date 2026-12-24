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
import { getExitExamDepartmentListsServer, getExitExamIndex } from "@shared/lib/exitExamServer";
import { groupExamsByExitYear, yearHubPath, yearLabel } from "@shared/lib/exitExamYears";
import { SITE_NAME, absoluteUrl, buildPageMetadata } from "@shared/lib/seo";
import { AMHARIC_TEXT_CLASS, EXIT_EXAM_AM, QUESTIONS_AND_ANSWERS_AM, amharicYearLabel } from "@shared/lib/amharicExitExam";

const seo = getCategorySeo("exit-exam");

/** Department exam counts change when encoders publish; refresh hourly. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const departments = (await getExitExamIndex()).filter((d) => d.examsCount > 0);
  const totalExams = departments.reduce((sum, d) => sum + d.examsCount, 0);
  // With live counts the description says what is actually on the page.
  const description =
    departments.length > 0
      ? `Ethiopian university Exit Exam practice: ${totalExams.toLocaleString("en-US")} past and model exams across ${departments.length} departments, with answers, explanations and timed tests.`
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
      `${EXIT_EXAM_AM} ${QUESTIONS_AND_ANSWERS_AM}`,
      "ሞዴል የመውጫ ፈተና",
    ],
  });
}

export default async function ExamsExitExamPage() {
  // The full index (so slugs match every other page), then only departments
  // with at least one published exam.
  const departments = (await getExitExamIndex()).filter((d) => d.examsCount > 0);
  const totalExams = departments.reduce((sum, d) => sum + d.examsCount, 0);
  const path = categoryPath(seo);
  // Years with at least one department's exams, for "exit exam 2016"-style
  // searches. Empty (and the section hidden) if the lists can't be loaded.
  const yearCounts = new Map<string, number>();
  for (const { exams } of await getExitExamDepartmentListsServer()) {
    for (const group of groupExamsByExitYear(exams)) {
      yearCounts.set(group.year, (yearCounts.get(group.year) ?? 0) + group.exams.length);
    }
  }
  const years = [...yearCounts.entries()].sort(([a], [b]) => Number(b) - Number(a));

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
                <Link
                  href="/guides/ethiopian-exit-exam-study-plan"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Read the preparation guide
                </Link>
                <Link
                  href="/guides/ethiopian-exit-exam-questions-and-answers-practice"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  How to practise questions
                </Link>
                <Link
                  href="/best-exam-preparation-platforms-ethiopia"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Compare preparation platforms
                </Link>
                <Link
                  href="/guides/how-to-practise-exit-exam-questions-with-answers"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  How to practise questions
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

      {years.length > 0 && (
        <section aria-labelledby="exit-exam-years" className="border-t border-line bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <h2 id="exit-exam-years" className="font-display text-2xl font-bold text-ink">
              Exit exam questions and answers by year
            </h2>
            <p lang="am" className={`mt-1 text-base text-ink-soft ${AMHARIC_TEXT_CLASS}`}>
              {EXIT_EXAM_AM} {QUESTIONS_AND_ANSWERS_AM} በዓመት
            </p>
            <p className="mt-2 max-w-3xl text-sm text-ink-soft">
              Looking for a particular year&apos;s exam? Each year lists every department that has exams from it.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {years.map(([year, count]) => (
                <li key={year}>
                  <Link
                    href={yearHubPath(year)}
                    className="inline-block rounded-full border border-line px-4 py-2 text-sm text-ink hover:border-primary/40 hover:bg-mist"
                  >
                    Exit exam {yearLabel(year)}{" "}
                    <span className="text-ink-soft">({count.toLocaleString("en-US")})</span>
                    <span lang="am" className={`ml-2 text-ink-soft ${AMHARIC_TEXT_CLASS}`}>
                      {amharicYearLabel(year)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="exit-exam-preparation-guide" className="border-t border-line bg-mist/50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">A practical preparation guide</p>
            <h2 id="exit-exam-preparation-guide" className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              How to prepare for the Ethiopian university Exit Exam
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-soft">
              Effective preparation starts with the requirements of your own degree programme. Use the department
              directory above to find relevant practice material, and use the steps below to organise your revision.
            </p>
          </div>
          <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-2xl border border-line bg-white p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 1</span>
              <h3 className="mt-2 font-display text-lg font-bold text-ink">Choose your department</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Open the department that matches your degree programme. Start with its available past and model exam sets.
              </p>
            </li>
            <li className="rounded-2xl border border-line bg-white p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 2</span>
              <h3 className="mt-2 font-display text-lg font-bold text-ink">Check the blueprint</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Review the department blueprint where one is available to understand the listed courses, topics and question distribution.
              </p>
              <Link href="/blueprint" className="mt-3 inline-flex text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-dark">
                Browse Exit Exam blueprints
              </Link>
            </li>
            <li className="rounded-2xl border border-line bg-white p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 3</span>
              <h3 className="mt-2 font-display text-lg font-bold text-ink">Practise and review</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Work through questions by course and year. Check the correct answers and read explanations where provided.
              </p>
            </li>
            <li className="rounded-2xl border border-line bg-white p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Step 4</span>
              <h3 className="mt-2 font-display text-lg font-bold text-ink">Test your timing</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Take timed practice exams, review the questions you missed and revisit the topics that need more work.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <CategorySeoSection seo={seo} hub />
    </>
  );
}
