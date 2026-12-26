import type { Metadata } from "next";
import SaveAsPdfButton from "@features/blueprint/SaveAsPdfButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, BookOpenCheck, ChevronRight, Lock, LogIn } from "lucide-react";
import JsonLd from "@/components/SEO/JsonLd";
import DepartmentBlueprint, { type DepartmentBlueprintStats } from "@shared/components/blueprint/DepartmentBlueprint";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import {
  getBlueprintDepartmentInfo,
  getBlueprintTreeServer,
  type BlueprintDepartmentInfo,
} from "@shared/lib/blueprintServer";
import { departmentCourses, EXIT_EXAM_HUB_PATH } from "@shared/lib/exitExamDepartments";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd, SITE_URL } from "@shared/lib/seo";
import type { Blueprint } from "@shared/lib/apiTypes";
import {
  blueprintDescription,
  blueprintFacts,
  blueprintOutline,
  formatAcademicYear,
  pickPublishedBlueprint,
  summarizeOutline,
  type BlueprintFacts,
  type BlueprintSummary,
  type OutlineTheme,
  type RawBlueprint,
} from "@features/blueprint/publicBlueprint";
import { AMHARIC_TEXT_CLASS, amharicBlueprintHeading, amharicBlueprintKeywords } from "@shared/lib/amharicExitExam";
import { getDepartmentExamsServer } from "@shared/lib/exitExamServer";
import { departmentYearPath, groupExamsByExitYear, yearLabel } from "@shared/lib/exitExamYears";

/**
 * Regenerated at most hourly (blueprints change a few times a year). The data
 * comes from an in-memory copy that is refreshed hourly and kept through
 * backend errors for up to a day, so a backend hiccup during regeneration
 * normally still renders the last good data.
 */
export const revalidate = 3600;

type Params = Promise<{ id: string }>;

type PublishedState = {
  kind: "published";
  dept: BlueprintDepartmentInfo;
  blueprint: RawBlueprint;
  outline: OutlineTheme[];
  summary: BlueprintSummary;
  facts: BlueprintFacts;
};

type PageState =
  | PublishedState
  | { kind: "empty"; dept: BlueprintDepartmentInfo }
  | { kind: "restricted"; dept: BlueprintDepartmentInfo };

/** The backend failed and no earlier copy is held: say so, and keep the response out of the index. */
type Unavailable = { kind: "unavailable" };

/**
 * Loads the department and its newest published blueprint from the backend's
 * public read-only endpoints. Null when the department doesn't exist;
 * "unavailable" when the backend fails and no earlier copy is held, so a
 * temporary failure is never shown or indexed as "no blueprint".
 */
const loadPage = cache(async (id: string): Promise<PageState | Unavailable | null> => {
  if (!/^\d{1,9}$/.test(id)) return null;
  try {
    return await loadState(id);
  } catch {
    return { kind: "unavailable" };
  }
});

async function loadState(id: string): Promise<PageState | null> {
  const dept = await getBlueprintDepartmentInfo(id);
  if (!dept) return null;
  const tree = await getBlueprintTreeServer(id);
  if (tree.status === "restricted") return { kind: "restricted", dept };
  const blueprint = pickPublishedBlueprint(tree.blueprints);
  if (!blueprint) return { kind: "empty", dept };
  const outline = blueprintOutline(blueprint);
  return { kind: "published", dept, blueprint, outline, summary: summarizeOutline(outline), facts: blueprintFacts(blueprint) };
}

const pagePath = (id: string) => `/blueprint/department/${id}`;

function pageTitle(state: PageState): string {
  // Keep the complete department identity in the title. Truncating every
  // name to the first 26 characters caused distinct long department names
  // to collapse into the same title in search results.
  const name = state.dept.name.replace(/\s+/g, " ").trim();
  const abbreviation = state.dept.abbreviation?.trim();
  const identity = abbreviation ? `${name} (${abbreviation})` : name;
  return `${identity} Exit Exam Blueprint PDF | Ofijan`;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const state = await loadPage(id);
  if (!state) notFound();
  if (state.kind === "unavailable") {
    return buildPageMetadata({
      title: "Exit Exam Blueprint",
      description: "This exit exam blueprint could not be loaded just now.",
      path: pagePath(id),
      noIndex: true,
    });
  }

  if (state.kind === "published") {
    return buildPageMetadata({
      title: pageTitle(state),
      description: blueprintDescription(state.dept.name, state.summary, state.facts),
      path: pagePath(id),
      keywords: [
        `${state.dept.name} exit exam blueprint`,
        `${state.dept.name} exit exam`,
        "exit exam blueprint",
        ...amharicBlueprintKeywords(state.dept.name),
      ],
    });
  }

  // Missing or non-public blueprints stay out of search results; their links are still followed.
  return buildPageMetadata({
    title: pageTitle(state),
    description:
      state.kind === "restricted"
        ? `The ${state.dept.name} exit exam blueprint is available to signed-in users.`
        : `No ${state.dept.name} exit exam blueprint has been published on Ofijan yet. See study areas to start with and practise past exit exam questions.`,
    path: pagePath(id),
    noIndex: true,
  });
}

/* ─── Small helpers ─────────────────────────────────────────────────────── */

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function tileStats(outline: OutlineTheme[], summary: BlueprintSummary): DepartmentBlueprintStats {
  const courses = outline.flatMap((t) => t.courses);
  const weighted = courses.filter((c) => c.weight != null);
  return {
    themes: summary.themes,
    courses: summary.courses,
    outcomes: summary.outcomes,
    items: summary.items,
    itemsPartial: summary.items != null && summary.coursesWithItems < summary.courses,
    // A total is shown only when every course states its weight.
    totalWeight:
      courses.length > 0 && weighted.length === courses.length
        ? Math.round(weighted.reduce((s, c) => s + (c.weight ?? 0), 0) * 100) / 100
        : null,
  };
}

/** Only what the interactive table needs, so the page doesn't ship unused parts of the tree. */
function clientBlueprint(bp: RawBlueprint): Blueprint {
  return {
    id: bp.id,
    department_id: bp.department_id,
    academic_year_ec: bp.academic_year_ec,
    published_date: bp.published_date ?? null,
    compiled_by: bp.compiled_by ?? null,
    themes: bp.themes ?? [],
  };
}

function introText(state: PublishedState): string {
  const { dept, summary, facts } = state;
  const year = formatAcademicYear(facts.academicYear);
  const scope =
    summary.themes > 0
      ? `${plural(summary.courses, "course")} in ${plural(summary.themes, "theme")}`
      : plural(summary.courses, "course");
  const items =
    summary.items == null
      ? ""
      : summary.coursesWithItems === summary.courses
        ? ` It plans ${summary.items} questions across those courses.`
        : ` ${summary.coursesWithItems} of the courses state how many questions they carry.`;
  return `The ${dept.name} exit exam blueprint${year ? ` for ${year}` : ""} lists ${scope} that the exam is built on, with the chapters, topics and learning outcomes for each.${items} Use it to see which courses matter most, then practise with real ${dept.name} exit exam questions.`;
}

/* ─── Page ──────────────────────────────────────────────────────────────── */

export default async function DepartmentBlueprintPage({ params }: { params: Params }) {
  const { id } = await params;
  const state = await loadPage(id);
  if (!state) notFound();
  if (state.kind === "unavailable") return <Unavailable path={pagePath(id)} />;

  const { dept } = state;
  const path = pagePath(id);
  const title = pageTitle(state);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Exam blueprints", path: "/blueprint" },
    { name: `${dept.name} blueprint`, path },
  ];
  const practiceHref = dept.practicePath ?? EXIT_EXAM_HUB_PATH;
  const practiceLabel = dept.practicePath
    ? `Practise ${dept.name} exit exam questions`
    : "Browse exit exam practice by department";
  const practiceYears = state.kind === "published" ? await loadPracticeYears(dept) : [];

  const structuredData: unknown[] = [breadcrumbJsonLd(crumbs)];
  const blueprintFaqs = state.kind === "published" ? buildBlueprintFaqs(dept.name, state.summary, state.facts, state.outline) : [];
  if (state.kind === "published") {
    const courses = state.outline.flatMap((t) => t.courses);
    structuredData.push({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${absoluteUrl(path)}#webpage`,
      url: absoluteUrl(path),
      name: title,
      description: blueprintDescription(dept.name, state.summary, state.facts),
      inLanguage: "en",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@type": "Thing", name: `${dept.name} exit exam` },
      mainEntity: {
        "@type": "ItemList",
        name: `${dept.name} exit exam blueprint courses`,
        numberOfItems: courses.length,
        itemListElement: courses.map((course, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Course",
            "@id": `${absoluteUrl(path)}#course-${i + 1}`,
            name: course.name,
            ...(course.weight != null || course.items != null
              ? {
                  description: [
                    course.weight != null ? `Blueprint weight: ${course.weight}%.` : null,
                    course.items != null ? `Planned question count: ${course.items}.` : null,
                  ].filter(Boolean).join(" "),
                }
              : {}),
          },
        })),
      },
    });
    structuredData.push(faqJsonLd(blueprintFaqs));
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      <JsonLd data={structuredData} />

      {/* ============================ HERO ============================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4a409d] to-[#2d2a5e] text-white print:bg-none print:text-gray-900">
        <div
          className="absolute inset-0 opacity-[0.12] print:hidden"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
          aria-hidden="true"
        />
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl print:hidden" aria-hidden="true" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-[#7b6fd8]/40 blur-3xl print:hidden" aria-hidden="true" />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <nav aria-label="Breadcrumb" className="mb-6 print:hidden">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-white/75">
              <li>
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3 w-3" />
              </li>
              <li>
                <Link href="/blueprint" className="inline-flex items-center gap-1 hover:text-white">
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  Exam blueprints
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3 w-3" />
              </li>
              <li aria-current="page" className="text-white">
                {dept.name}
              </li>
            </ol>
          </nav>

          <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            {dept.name}{" "}
            <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent print:text-gray-900">
              Exit Exam Blueprint
            </span>
          </h1>
          <p lang="am" className={`mb-3 text-lg text-white/85 print:text-gray-700 ${AMHARIC_TEXT_CLASS}`}>
            {amharicBlueprintHeading(dept.name)}
          </p>

          {state.kind === "published" ? (
            <p className="max-w-3xl text-base leading-relaxed text-white/85 print:text-gray-700">{introText(state)}</p>
          ) : state.kind === "empty" ? (
            <p className="max-w-3xl text-base leading-relaxed text-white/85">
              No {dept.name} exit exam blueprint has been published on Ofijan yet. Until it is, you can start with the
              study areas below and practise past exit exam questions.
            </p>
          ) : (
            <p className="max-w-3xl text-base leading-relaxed text-white/85">
              The {dept.name} exit exam blueprint isn&apos;t public. Sign in to see it.
            </p>
          )}

          {state.kind === "published" && (
            <dl className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
              {(
                [
                  ["Academic year", formatAcademicYear(state.facts.academicYear)],
                  ["Blueprint", state.facts.title],
                  ["Published", state.facts.publishedDate],
                  ["Compiled by", state.facts.compiledBy],
                ] as const
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div
                    key={k}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 print:border-gray-300"
                  >
                    <dt className="text-white/70 print:text-gray-500">{k}:</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              {dept.examsCount > 0 && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 print:hidden">
                  <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <dt className="sr-only">Practice exams</dt>
                  <dd>{plural(dept.examsCount, "practice exam")}</dd>
                </div>
              )}
            </dl>
          )}

          {state.kind === "published" && (
            <div className="mt-6">
              <SaveAsPdfButton label={`Save the ${dept.name} blueprint as PDF`} />
            </div>
          )}
        </div>

        <svg
          className="relative block w-full text-gray-50 print:hidden"
          viewBox="0 0 1440 60"
          fill="currentColor"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <TitleSponsor page="blueprint_department" innerClassName="" />
        {state.kind === "published" && (
          <>
            <DepartmentBlueprint
              department={{ id: dept.id, name: dept.name, abbreviation: dept.abbreviation }}
              blueprint={clientBlueprint(state.blueprint)}
              stats={tileStats(state.outline, state.summary)}
            />
            <CourseOutline department={dept.name} outline={state.outline} />
            <BlueprintFaqSection faqs={blueprintFaqs} />
            <AboutBlueprint facts={state.facts} practiceHref={practiceHref} practiceLabel={practiceLabel} />
            {practiceYears.length > 0 && dept.practicePath && (
              <PracticeByYear department={dept.name} practicePath={dept.practicePath} years={practiceYears} />
            )}
          </>
        )}

        {state.kind === "empty" && (
          <StudyAreas department={dept.name} practiceHref={practiceHref} practiceLabel={practiceLabel} />
        )}

        {state.kind === "restricted" && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-bold text-amber-800">Sign in to view this blueprint</h2>
            <Link
              href={`/login?redirect=${encodeURIComponent(path)}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-amber-700"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Sign in
            </Link>
          </div>
        )}

        <p className="text-sm text-gray-600 print:hidden">
          <Link href="/blueprint" className="font-semibold text-[#594fb6] hover:underline">
            See the exit exam blueprints for other departments
          </Link>
        </p>
      </div>
    </main>
  );
}


function buildBlueprintFaqs(
  department: string,
  summary: BlueprintSummary,
  facts: BlueprintFacts,
  outline: OutlineTheme[],
): { question: string; answer: string }[] {
  const courses = outline.flatMap((theme) => theme.courses);
  const courseNames = courses.slice(0, 7).map((course) => course.name);
  const remaining = Math.max(0, courses.length - courseNames.length);
  const courseAnswer = courses.length
    ? `${courseNames.join(", ")}${remaining ? `, and ${remaining} more course${remaining === 1 ? "" : "s"}` : ""}.`
    : `The published ${department} blueprint does not list named courses.`;

  const weighted = courses.filter((course) => course.weight != null);
  const weightAnswer = weighted.length === 0
    ? `The published ${department} blueprint record does not provide course weights. Ofijan does not estimate missing weights.`
    : weighted.length === courses.length
      ? `The record provides a weight for each of its ${courses.length} courses. The weights are shown as recorded in the course table.`
      : `The record provides weights for ${weighted.length} of ${courses.length} courses. Courses without a recorded weight are left unweighted rather than estimated.`;

  const yearAnswer = facts.academicYear
    ? `The published record identifies its academic year as ${formatAcademicYear(facts.academicYear)}.`
    : `The published ${department} blueprint record does not specify an academic year.`;

  return [
    {
      question: `Which courses are included in the ${department} exit exam blueprint?`,
      answer: `The published blueprint lists ${summary.courses} courses. ${courseAnswer}`,
    },
    {
      question: `Does the ${department} exit exam blueprint show course weights?`,
      answer: weightAnswer,
    },
    {
      question: `Which academic year does the ${department} exit exam blueprint cover?`,
      answer: yearAnswer,
    },
  ];
}

function BlueprintFaqSection({ faqs }: { faqs: { question: string; answer: string }[] }) {
  return (
    <section aria-labelledby="blueprint-faq-heading" className="rounded-2xl border border-gray-200 bg-white p-6">
      <h2 id="blueprint-faq-heading" className="text-lg font-bold text-gray-900">Frequently asked questions about this blueprint</h2>
      <div className="mt-3 divide-y divide-gray-100">
        {faqs.map((faq) => (
          <details key={faq.question} className="py-3">
            <summary className="cursor-pointer font-semibold text-gray-800">{faq.question}</summary>
            <p className="mt-2 text-sm leading-6 text-gray-600">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * Exit exam years this department has practice exams from (newest first),
 * for links to its year pages. Empty when the department has no practice
 * page or its exams can't be loaded, so the blueprint page never fails on it.
 */
async function loadPracticeYears(dept: BlueprintDepartmentInfo): Promise<{ year: string; count: number }[]> {
  if (!dept.practicePath) return [];
  try {
    const exams = await getDepartmentExamsServer(String(dept.id));
    return groupExamsByExitYear(exams).map((g) => ({ year: g.year, count: g.exams.length }));
  } catch {
    return [];
  }
}

/* ─── Sections ──────────────────────────────────────────────────────────── */

function PracticeByYear({
  department,
  practicePath,
  years,
}: {
  department: string;
  practicePath: string;
  years: { year: string; count: number }[];
}) {
  return (
    <section aria-labelledby="practice-years-heading" className="rounded-2xl border border-gray-200 bg-white p-6 print:hidden">
      <h2 id="practice-years-heading" className="text-lg font-bold text-gray-900">
        Practise {department} exit exam questions by year
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {years.map(({ year, count }) => (
          <li key={year}>
            <Link
              href={departmentYearPath(practicePath, year)}
              className="inline-block rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-800 hover:border-[#594fb6]/40 hover:bg-[#594fb6]/5"
            >
              {department} exit exam {yearLabel(year)} <span className="text-gray-500">({count})</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Unavailable({ path }: { path: string }) {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-20">
      <div className="mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-gray-900">This blueprint could not be loaded just now</h1>
        <p className="mt-2 text-sm text-gray-600">Please try again in a few minutes.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3 text-sm font-semibold">
          <a href={path} className="rounded-xl bg-[#594fb6] px-4 py-2 text-white hover:bg-[#4a409d]">
            Try again
          </a>
          <Link href="/blueprint" className="rounded-xl border border-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-50">
            All exam blueprints
          </Link>
        </div>
      </div>
    </main>
  );
}

/** Chapters, topics and outcomes for every course, in the first HTML; collapsed until opened. */
function CourseOutline({ department, outline }: { department: string; outline: OutlineTheme[] }) {
  const hasDetail = outline.some((t) =>
    t.courses.some((c) => c.chapters.length > 0 || c.outcomes.length > 0 || c.generalObjective),
  );
  return (
    <section aria-labelledby="outline-heading" className="space-y-4">
      <div>
        <h2 id="outline-heading" className="text-xl font-bold text-gray-900">
          {department} courses, chapters and topics
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          {hasDetail
            ? "Open a course to see the chapters, topics and learning outcomes the blueprint lists for it."
            : "The courses this blueprint lists."}
        </p>
      </div>

      {outline.map((theme, ti) => (
        <div key={`${theme.name ?? "courses"}-${ti}`} className="space-y-2">
          {theme.name && (
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#594fb6]">
              {theme.name}
              {theme.share != null && (
                <span className="ml-2 font-semibold normal-case text-gray-500">({theme.share}% of the exam)</span>
              )}
            </h3>
          )}
          <ul className="space-y-2">
            {theme.courses.map((course, ci) => {
              const detail = course.chapters.length > 0 || course.outcomes.length > 0 || Boolean(course.generalObjective);
              const meta = [
                course.code,
                course.weight != null ? `${course.weight}% weight` : null,
                course.items != null ? plural(course.items, "planned question") : null,
              ].filter(Boolean);
              const heading = (
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-semibold text-gray-900">{course.name}</span>
                  {meta.length > 0 && <span className="text-xs font-semibold text-gray-500">{meta.join(" · ")}</span>}
                </span>
              );
              const types = [
                course.cognitive != null ? `${course.cognitive} knowledge` : null,
                course.attitude != null ? `${course.attitude} attitude` : null,
                course.psychomotor != null ? `${course.psychomotor} practical skill` : null,
              ].filter(Boolean);
              return (
                <li key={`${course.name}-${ci}`} className="rounded-xl border border-gray-200 bg-white">
                  {detail ? (
                    <details>
                      <summary className="cursor-pointer px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#594fb6]">
                        {heading}
                      </summary>
                      <div className="space-y-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-700">
                        {course.generalObjective && <p>{course.generalObjective}</p>}
                        {types.length > 0 && <p className="text-xs text-gray-500">Questions by type: {types.join(", ")}</p>}
                        {course.chapters.length > 0 && (
                          <div>
                            <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">Chapters and topics</h4>
                            <ul className="list-disc space-y-1 pl-5">
                              {course.chapters.map((ch) => (
                                <li key={ch.name}>
                                  {ch.name}
                                  {ch.topics.length > 0 && <span className="text-gray-500">: {ch.topics.join("; ")}</span>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {course.outcomes.length > 0 && (
                          <div>
                            <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">Learning outcomes</h4>
                            <ul className="list-disc space-y-1 pl-5">
                              {course.outcomes.map((o) => (
                                <li key={o}>{o}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </details>
                  ) : (
                    <div className="px-4 py-3 text-sm">{heading}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function AboutBlueprint({
  facts,
  practiceHref,
  practiceLabel,
}: {
  facts: BlueprintFacts;
  practiceHref: string;
  practiceLabel: string;
}) {
  return (
    <section
      aria-labelledby="about-heading"
      className="grid gap-6 rounded-2xl border border-gray-200 bg-white p-6 md:grid-cols-2"
    >
      <div>
        <h2 id="about-heading" className="text-lg font-bold text-gray-900">
          About this blueprint
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          Ofijan shows this blueprint as it is recorded in Ofijan&apos;s blueprint library
          {facts.compiledBy ? `, compiled by ${facts.compiledBy}` : ""}
          {facts.publishedDate ? ` and dated ${facts.publishedDate}` : ""}. Ofijan is not the Ministry of Education.
          Check your university and the Ministry&apos;s official notices for the newest version before the exam.
        </p>
      </div>
      <div>
        <h2 className="text-lg font-bold text-gray-900">How to use it</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-600">
          <li>Start with the courses that carry the most weight or questions.</li>
          <li>Work through each course&apos;s chapters and learning outcomes.</li>
          <li>Practise timed questions and note the courses where you lose marks.</li>
        </ol>
        <Link
          href={practiceHref}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#4a409d] print:hidden"
        >
          {practiceLabel}
        </Link>
      </div>
    </section>
  );
}

/** Shown when no blueprint is published: Ofijan's own study guidance, labelled as such. */
function StudyAreas({
  department,
  practiceHref,
  practiceLabel,
}: {
  department: string;
  practiceHref: string;
  practiceLabel: string;
}) {
  const courses = departmentCourses(department);
  return (
    <section aria-labelledby="study-heading" className="rounded-2xl border border-gray-200 bg-white p-6">
      <h2 id="study-heading" className="text-lg font-bold text-gray-900">
        {courses.length ? `Study areas to start with for ${department}` : `Preparing for the ${department} exit exam`}
      </h2>
      {courses.length > 0 && (
        <>
          <p className="mt-2 text-sm text-gray-600">
            This is Ofijan&apos;s general study guide for the degree, not the official blueprint. It has no course
            weights or question numbers.
          </p>
          <ul className="mt-3 grid list-inside list-disc gap-x-6 gap-y-1 text-sm text-gray-700 sm:grid-cols-2">
            {courses.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-4 text-sm text-gray-600">
        Check your university and the Ministry of Education&apos;s official notices for the blueprint that applies to
        you.
      </p>
      <Link
        href={practiceHref}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#4a409d]"
      >
        {practiceLabel}
      </Link>
    </section>
  );
}
