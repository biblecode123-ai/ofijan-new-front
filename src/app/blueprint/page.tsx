import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/SEO/JsonLd";
import BlueprintPage from "@shared/pages/BlueprintPage";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import { getBlueprintDirectoryServer, type BlueprintDirectoryEntry } from "@shared/lib/blueprintServer";
import { EXIT_EXAM_HUB_PATH, EXIT_EXAM_PASS_MARK } from "@shared/lib/exitExamDepartments";
import { breadcrumbJsonLd, buildPageMetadata, itemListJsonLd } from "@shared/lib/seo";
import { formatAcademicYear } from "@features/blueprint/publicBlueprint";
import type { DirectoryDepartment } from "@features/blueprint/departmentDirectory";
import { AMHARIC_TEXT_CLASS, BLUEPRINT_HUB_AM, amharicBlueprintKeywords } from "@shared/lib/amharicExitExam";

/**
 * Regenerated at most hourly (blueprints change a few times a year). The data
 * comes from an in-memory copy that is refreshed hourly and kept through
 * backend errors for up to a day, so a backend hiccup during regeneration
 * normally still renders the last good data.
 */
export const revalidate = 3600;

const PAGE_TITLE = "Ethiopian University Exit Exam Blueprints by Department";

export async function generateMetadata(): Promise<Metadata> {
  // The newest academic year any listed blueprint has, e.g. "2018 E.C.",
  // because searchers ask for "blueprint for exit exam 2018 pdf".
  let latestYear: string | null = null;
  let departments = 0;
  try {
    const directory = await getBlueprintDirectoryServer();
    departments = directory.length;
    const years = directory
      .map((d) => d.academicYear)
      .filter((y): y is string => !!y && /\d{4}/.test(y))
      .sort((a, b) => Number(b.match(/\d{4}/)![0]) - Number(a.match(/\d{4}/)![0]));
    latestYear = years[0] ? formatAcademicYear(years[0]) : null;
  } catch {
    // Fall back to the general title.
  }
  return buildPageMetadata({
    title: latestYear
      ? `Exit Exam Blueprint ${latestYear} by Department (PDF)`
      : "Exit Exam Blueprints by Department (PDF)",
    description: `${departments > 0 ? `${departments} departments' ` : "Every department's "}Ethiopian university exit exam blueprint${latestYear ? ` for ${latestYear}` : ""}: themes, courses, chapters and question weights. Read online or save each one as a PDF.`,
    path: "/blueprint",
    keywords: [
      "exit exam blueprint",
      "blueprint for exit exam pdf",
      ...(latestYear ? [`blueprint for exit exam ${latestYear.match(/\d{4}/)![0]} pdf`] : []),
      "Ethiopian exit exam blueprint",
      "exit exam blueprint by department",
      "university exit exam course weights",
      ...amharicBlueprintKeywords(),
    ],
  });
}

function toDirectoryDepartment(d: BlueprintDirectoryEntry): DirectoryDepartment {
  return {
    id: d.id,
    name: d.name,
    abbreviation: d.abbreviation,
    exams_count: d.examsCount,
    academic_year: formatAcademicYear(d.academicYear),
  };
}

export default async function Blueprint() {
  let directory: BlueprintDirectoryEntry[] | null = null;
  try {
    directory = await getBlueprintDirectoryServer();
  } catch {
    directory = null;
  }

  const structuredData = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Exam blueprints", path: "/blueprint" },
    ]),
    ...(directory && directory.length > 0
      ? [
          itemListJsonLd(
            PAGE_TITLE,
            "/blueprint",
            directory.map((d) => ({ name: d.name, path: `/blueprint/department/${d.id}` })),
          ),
        ]
      : []),
  ];

  return (
    <>
      <JsonLd data={structuredData} />
      <BlueprintPage
        departments={directory ? directory.map(toDirectoryDepartment) : null}
        sponsor={<TitleSponsor page="blueprint" className="mx-auto mt-6 max-w-6xl px-4 sm:px-6 lg:px-8" innerClassName="" />}
      >
        <BlueprintGuide />
      </BlueprintPage>
    </>
  );
}

/** What a blueprint is and how to use it: plain answers students (and AI search) can quote. */
function BlueprintGuide() {
  return (
    <section aria-labelledby="blueprint-guide" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-line bg-white p-6 sm:p-10">
        <h2 id="blueprint-guide" className="font-display text-2xl font-bold text-ink">
          Exit exam blueprints explained
        </h2>
        <p lang="am" className={`mt-1 text-base text-ink-soft ${AMHARIC_TEXT_CLASS}`}>
          {BLUEPRINT_HUB_AM}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Need help turning a blueprint into a revision routine?{" "}
          <Link href="/guides/find-and-save-exit-exam-blueprint-pdf" className="font-semibold text-primary hover:underline">
            Learn how to find and save a department blueprint as a PDF
          </Link>
          {" · "}
          <Link href="/guides/how-to-use-exit-exam-blueprint" className="font-semibold text-primary hover:underline">
            Read the step-by-step blueprint study guide
          </Link>.
        </p>

        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold text-ink">What is an Ethiopian University Exit Exam blueprint?</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              The exit exam is the national test that undergraduate students in Ethiopia sit near the end of their
              degree. Each degree program has its own exam, and a blueprint (also called a table of specifications)
              is the plan for it. It names the themes and courses the questions come from, the learning outcomes they
              test and, where it states them, the share of the exam each course carries and the number of questions
              planned for it.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-ink">Why is the blueprint important?</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              The exam covers several years of courses, and they don&apos;t all carry the same number of questions.
              The blueprint shows where the questions are, so you can give the most time to the heaviest courses and
              avoid skipping a course that the exam does test. You need {EXIT_EXAM_PASS_MARK}% or more to pass.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-ink">How can students use it to prepare?</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
              <li>Open your department&apos;s blueprint and list its courses from the highest weight to the lowest.</li>
              <li>For each course, check the chapters, topics and learning outcomes and mark the ones you find weak.</li>
              <li>Revise the heavy, weak areas first, then the rest.</li>
              <li>
                Practise with past and model exams for your department in the{" "}
                <Link href={EXIT_EXAM_HUB_PATH} className="font-semibold text-primary hover:underline">
                  Exit Exam practice section
                </Link>
                , and go back to the blueprint for the courses where you lose marks.
              </li>
            </ol>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-ink">How do you read course weights and question numbers?</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              A course&apos;s weight is its share of the whole exam: a course at 10% carries about one question in ten.
              The planned number of items is how many questions the blueprint assigns to that course. Some blueprints
              split those items by learning domain: cognitive (knowledge and reasoning), attitude and psychomotor
              (practical skills). Ofijan shows these numbers only where the blueprint record includes them; when a
              page shows no weight or count, the record doesn&apos;t state one.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-lg font-semibold text-ink">Where can students find department-specific information?</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Each department above has its own blueprint page with its courses, chapters, topics and learning
              outcomes, and the academic year and source of the blueprint where they are recorded. Each department
              also has a practice page on Ofijan with its past and model exams. Ofijan is not the Ministry of
              Education, and these pages are not Ministry documents: each one names the blueprint&apos;s source where
              the record has one. Check your university and the Ministry&apos;s official notices for the newest version
              before the exam.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
