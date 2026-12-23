import Link from "next/link";
import { ChevronRight, BookOpenCheck, Building2 } from "lucide-react";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import { categoryPath, type CategorySeo, type FaqBlock } from "@shared/lib/categorySeo";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@shared/lib/seo";
import { EXIT_EXAM_CATEGORY_ID, buildExitExamDepartmentIndex, groupByField } from "@shared/lib/exitExamDepartments";
import JsonLd from "./JsonLd";

const MAX_DEPARTMENTS = 60;
const MAX_EXAMS = 48;

const GAT_REASONING_AREAS = [
  {
    id: "verbal-reasoning",
    title: "Verbal reasoning practice",
    description:
      "Verbal reasoning practice develops the ability to understand written information, recognise relationships between words, complete sentences and interpret arguments. Read each question carefully and use the information provided rather than relying on assumptions.",
    topics: [
      "Vocabulary, word meaning, synonyms and antonyms",
      "Analogies and relationships between words",
      "Sentence completion and sentence meaning",
      "Reading comprehension and passage-based questions",
      "Critical reading and interpretation of written arguments",
    ],
  },
  {
    id: "quantitative-reasoning",
    title: "Quantitative reasoning and mathematics practice",
    description:
      "Quantitative reasoning focuses on interpreting numbers and applying mathematical thinking to solve problems. Build accuracy with basic concepts first, then practise multi-step questions and learn to manage time without skipping the reasoning.",
    topics: [
      "Arithmetic, fractions, decimals and percentages",
      "Ratios, proportions, rates and averages",
      "Algebra, equations and number patterns",
      "Geometry, measurement and spatial relationships",
      "Statistics, probability and data interpretation",
    ],
  },
  {
    id: "analytical-reasoning",
    title: "Analytical and logical reasoning practice",
    description:
      "Analytical reasoning involves identifying rules, evaluating relationships, organising information and drawing conclusions. Work systematically: identify the conditions, separate facts from assumptions and check that each conclusion follows from the information given.",
    topics: [
      "Logical reasoning and deduction",
      "Sequences, patterns and pattern recognition",
      "Ordering, grouping and relationship problems",
      "Critical thinking and evaluating conclusions",
      "Multi-condition problem solving",
    ],
  },
] as const;

interface LinkItem {
  name: string;
  path: string;
  meta?: string;
}

function FaqAnswer({ blocks }: { blocks: FaqBlock[] }) {
  return (
    <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
      {blocks.map((block, i) => {
        if (block.type === "p") return <p key={i}>{block.text}</p>;
        if (block.type === "link") {
          const external = /^https?:\/\//.test(block.href);
          return (
            <p key={i}>
              <strong className="font-semibold text-ink">{block.label}:</strong>{" "}
              {external ? (
                <a
                  href={block.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all font-medium text-primary underline underline-offset-2 hover:no-underline"
                >
                  {block.text}
                </a>
              ) : (
                <Link
                  href={block.href}
                  className="break-all font-medium text-primary underline underline-offset-2 hover:no-underline"
                >
                  {block.text}
                </Link>
              )}
            </p>
          );
        }
        const ListTag = block.type === "ol" ? "ol" : "ul";
        return (
          <ListTag
            key={i}
            className={`space-y-2 pl-5 ${block.type === "ol" ? "list-decimal" : "list-disc"}`}
          >
            {block.items.map((item) => (
              <li key={item.text.slice(0, 32)}>
                {item.label && <strong className="font-semibold text-ink">{item.label}:</strong>}{" "}
                {item.text}
              </li>
            ))}
          </ListTag>
        );
      })}
    </div>
  );
}

function examTitle(exam: { exam_title?: string; name?: string; title?: string }): string {
  return String(exam.exam_title || exam.name || exam.title || "").trim();
}

/**
 * Server-rendered "About" block for an exam category page: intro copy,
 * crawlable links to the category's departments and exams, and FAQs, plus the
 * matching JSON-LD. Uses the same cached server data as the homepage, so it
 * adds no new backend endpoints; if the backend is unreachable it still renders
 * the copy and FAQs.
 */
export default async function CategorySeoSection({
  seo,
  hub = false,
}: {
  seo: CategorySeo;
  /**
   * The page above already shows the breadcrumb, the title and the linked
   * department list (the redesigned exit exam hub), so leave those out here
   * and keep the copy, FAQs and structured data.
   */
  hub?: boolean;
}) {
  const ids = new Set(seo.categoryIds.map(String));
  const path = categoryPath(seo);

  const isExitExam = ids.has(String(EXIT_EXAM_CATEGORY_ID));
  let departments: LinkItem[] = [];
  let groups: { field: string; items: LinkItem[] }[] = [];
  let exams: LinkItem[] = [];
  try {
    const data = await getHomepageDataServer();
    if (isExitExam) {
      // Every exit exam department, at its readable /exams/exit-exam/{slug}
      // URL, grouped by field so students (and crawlers) find theirs fast.
      const index = buildExitExamDepartmentIndex(data.departments).filter((d) => d.examsCount > 0);
      const toLink = (d: (typeof index)[number]): LinkItem => ({
        name: d.name,
        path: d.path,
        meta: `${d.examsCount} exam${d.examsCount === 1 ? "" : "s"}`,
      });
      groups = groupByField(index).map((g) => ({ field: g.field, items: g.departments.map(toLink) }));
      departments = index.map(toLink);
    } else departments = data.departments
      .filter((d) => {
        const cat = d.exam_category_id ?? d.category_id;
        return cat != null && ids.has(String(cat)) && d.exams_count > 0 && d.name;
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, MAX_DEPARTMENTS)
      .map((d) => ({
        name: d.name,
        path: `/exams/department/${d.id}`,
        meta: `${d.exams_count} exam${d.exams_count === 1 ? "" : "s"}`,
      }));

    exams = data.exams
      .filter((e) => e.category_id != null && ids.has(String(e.category_id)) && examTitle(e))
      .slice(0, MAX_EXAMS)
      .map((e) => ({
        name: examTitle(e),
        path: `/exam/${e.id}`,
        meta: e.totalQuestions ? `${e.totalQuestions} questions` : undefined,
      }));
  } catch {
    // Copy and FAQs still render without live data.
  }

  const listed = departments.length > 0 ? departments : exams;
  const structuredData = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Exams", path: "/exams" },
      { name: seo.name, path },
    ]),
    faqJsonLd(seo.faqs),
    // On a hub page the department list above already sends every
    // department to the browser (as links and as the hub's data), so a third
    // full copy as an ItemList is left out there.
    ...(!hub && listed.length > 0
      ? [itemListJsonLd(seo.title, path, listed.map(({ name, path: itemPath }) => ({ name, path: itemPath })))]
      : []),
  ];

  return (
    <section
      aria-labelledby="category-about-heading"
      className="border-t border-line bg-white"
    >
      <JsonLd data={structuredData} />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {!hub && (
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-soft">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-primary">Home</Link>
            </li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li>
              <Link href="/exams" className="hover:text-primary">Exams</Link>
            </li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-medium text-ink">{seo.name}</li>
          </ol>
        </nav>
        )}

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h2
              id="category-about-heading"
              className="font-display text-2xl font-bold text-ink sm:text-3xl"
            >
              {hub ? `About the ${seo.name.toLowerCase()}` : seo.title}
            </h2>
            {seo.intro.map((p) => (
              <p key={p.slice(0, 32)} className="mt-4 text-base leading-relaxed text-ink-soft">
                {p}
              </p>
            ))}
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-ink">Frequently asked questions</h2>
            <div className="mt-4 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-mist/60">
              {seo.faqs.map((faq) => (
                <details key={faq.question} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold text-ink marker:hidden">
                    <span>{faq.question}</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary transition-transform group-open:rotate-90"
                    />
                  </summary>
                  {faq.blocks ? (
                    <FaqAnswer blocks={faq.blocks} />
                  ) : (
                    <p className="mt-3 text-sm leading-relaxed text-ink-soft">{faq.answer}</p>
                  )}
                </details>
              ))}
            </div>
          </div>
        </div>

        {seo.slug === "gat" && (
          <div id="gat-study-areas" className="mt-12 scroll-mt-24">
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              NGAT and GAT practice areas
            </h2>
            <p className="mt-3 max-w-4xl text-base leading-relaxed text-ink-soft">
              Prepare across the main reasoning skills used in graduate admission aptitude
              preparation. These topic groups are a study guide, not a substitute for the
              official examination instructions for your session.
            </p>
            <nav aria-label="GAT reasoning practice areas" className="mt-5 flex flex-wrap gap-3">
              {GAT_REASONING_AREAS.map((area) => (
                <a
                  key={area.id}
                  href={`#${area.id}`}
                  className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-mist"
                >
                  {area.title}
                </a>
              ))}
            </nav>
            <div className="mt-6 grid gap-5 lg:grid-cols-3">
              {GAT_REASONING_AREAS.map((area) => (
                <article
                  key={area.id}
                  id={area.id}
                  className="scroll-mt-24 rounded-2xl border border-line bg-mist/50 p-5"
                >
                  <h3 className="font-display text-lg font-bold text-ink">{area.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{area.description}</p>
                  <h4 className="mt-4 text-sm font-semibold text-ink">Topics to practise</h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
                    {area.topics.map((topic) => <li key={topic}>{topic}</li>)}
                  </ul>
                  <Link
                    href="/exams/gat#gat-practice-exams"
                    className="mt-4 inline-flex text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-dark"
                  >
                    Browse NGAT / GAT practice exams
                  </Link>
                </article>
              ))}
            </div>
            <div className="mt-8">
              <h3 className="font-display text-xl font-bold text-ink">
                A practical way to prepare for the NGAT
              </h3>
              <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <li className="rounded-xl border border-line bg-white p-4">
                  <span className="text-xs font-bold uppercase tracking-wide text-primary">1 · Diagnose</span>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Try a short set from each reasoning area and note where you lose accuracy or take too long.
                  </p>
                </li>
                <li className="rounded-xl border border-line bg-white p-4">
                  <span className="text-xs font-bold uppercase tracking-wide text-primary">2 · Strengthen</span>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Practise one topic at a time. Review the concept or reasoning method behind each missed question.
                  </p>
                </li>
                <li className="rounded-xl border border-line bg-white p-4">
                  <span className="text-xs font-bold uppercase tracking-wide text-primary">3 · Mix</span>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Combine verbal, quantitative and analytical questions so you learn to switch between different tasks.
                  </p>
                </li>
                <li className="rounded-xl border border-line bg-white p-4">
                  <span className="text-xs font-bold uppercase tracking-wide text-primary">4 · Time</span>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Take timed practice exams, then review both incorrect answers and questions that took too long.
                  </p>
                </li>
              </ol>
              <Link
                href="/exams/gat#gat-practice-exams"
                className="mt-5 inline-flex items-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
              >
                Start NGAT / GAT practice
              </Link>
            </div>
          </div>
        )}

        {!hub && listed.length > 0 && (
          <div className="mt-12">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
              {departments.length > 0 ? (
                <Building2 aria-hidden="true" className="h-5 w-5 text-primary" />
              ) : (
                <BookOpenCheck aria-hidden="true" className="h-5 w-5 text-primary" />
              )}
              {departments.length > 0 ? `${seo.name} departments` : `${seo.name} exams`}
            </h2>
            {groups.length > 0 ? (
              groups.map((group) => (
                <div key={group.field} className="mt-6">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-soft">{group.field}</h3>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((item) => (
                      <li key={item.path}>
                        <Link
                          href={item.path}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition-colors hover:border-primary/40 hover:bg-mist"
                        >
                          <span className="font-medium text-ink">{item.name} exit exam</span>
                          {item.meta && <span className="shrink-0 text-xs text-ink-soft">{item.meta}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            ) : (
            <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {listed.map((item) => (
                <li key={item.path}>
                  <Link
                    href={item.path}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition-colors hover:border-primary/40 hover:bg-mist"
                  >
                    <span className="font-medium text-ink">{item.name}</span>
                    {item.meta && <span className="shrink-0 text-xs text-ink-soft">{item.meta}</span>}
                  </Link>
                </li>
              ))}
            </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
