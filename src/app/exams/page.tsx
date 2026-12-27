import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BrainCircuit, ChevronRight, GraduationCap, Zap } from "lucide-react";
import ExitExamHub from "@apps/exams/components/ExitExamHub";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import JsonLd from "@/components/SEO/JsonLd";
import { getCategorySeo, categoryPath } from "@shared/lib/categorySeo";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import { breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Exit Exam and NGAT Practice Exams",
  description: "Practise Ethiopian university exit exam questions by department and NGAT (Graduate Admission Test) questions, with answers, explanations and timed mock tests on Ofijan.",
  path: "/exams",
});

/** Exam counts change when encoders publish; refresh with the canonical five-minute inventory window. */
export const revalidate = 300;

const exitSeo = getCategorySeo("exit-exam");
const gatSeo = getCategorySeo("gat");

async function ngatExamCount(): Promise<number> {
  try {
    const { categories } = await getHomepageDataServer();
    const ngat = categories.find(
      (c) => String(c.slug).toLowerCase() === "gat" || gatSeo.categoryIds.includes(Number(c.id)),
    );
    return Number(ngat?.exam_count) || 0;
  } catch {
    return 0;
  }
}

/**
 * The exams hub, rendered on the server: the site covers two exams, so the
 * two hub cards are fixed here rather than depending on the category API
 * (which showed only the exit exam card), and the department list below is
 * in the first HTML for crawlers.
 */
export default async function Exams() {
  const [index, ngatCount] = await Promise.all([getExitExamIndex(), ngatExamCount()]);
  const departments = index.filter((d) => d.examsCount > 0);
  const exitExamCount = departments.reduce((sum, d) => sum + d.examsCount, 0);

  const hubs = [
    {
      href: categoryPath(exitSeo),
      icon: GraduationCap,
      title: "Exit exam",
      text: "Past and model exit exams for every university department, with answers and explanations.",
      meta:
        departments.length > 0
          ? `${departments.length.toLocaleString("en-US")} departments, ${exitExamCount.toLocaleString("en-US")} exams`
          : null,
    },
    {
      href: categoryPath(gatSeo),
      icon: BrainCircuit,
      title: "NGAT (GAT)",
      text: "Verbal, quantitative and analytical reasoning practice for the National Graduate Admission Test.",
      meta: ngatCount > 0 ? `${ngatCount.toLocaleString("en-US")} exams` : null,
    },
    {
      href: "/quiz",
      icon: Zap,
      title: "Daily quizzes",
      text: "Build a regular study habit with daily and weekly quizzes, XP, streaks and leagues.",
      meta: "Short practice challenges",
    },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Exams", path: "/exams" },
        ])}
      />
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-primary-light text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-sm text-white/70">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-white">Home</Link>
              </li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li aria-current="page" className="font-medium text-white">Exams</li>
            </ol>
          </nav>
          <div className="mt-8 max-w-3xl">
            <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              Exit exam and NGAT practice exams
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              Practise the Ethiopian university exit exam by department and the National Graduate Admission
              Test (NGAT, also called GAT), with answers, explanations and timed mock tests.
            </p>
          </div>

          <ul className="mt-8 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-3">
            {hubs.map(({ href, icon: Icon, title, text, meta }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex h-full flex-col rounded-2xl bg-white p-5 text-ink shadow-lg shadow-black/10 ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:shadow-xl"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="font-display text-xl font-bold">{title}</span>
                  </span>
                  <span className="mt-3 text-sm leading-relaxed text-ink-soft">{text}</span>
                  <span className="mt-auto flex items-center justify-between pt-4 text-sm">
                    <span className="font-medium text-ink-soft">{meta}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      Start practising
                      <ArrowRight aria-hidden="true" className="h-4 w-4 transition group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <TitleSponsor page="exams" className="pt-6" />

      <ExitExamHub initialDepartments={departments} />
    </>
  );
}
