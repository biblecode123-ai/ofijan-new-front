import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, FileCheck2, GraduationCap, Layers, Target } from "lucide-react";
import ExitExamHub from "@apps/exams/components/ExitExamHub";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { EXIT_EXAM_PASS_MARK } from "@shared/lib/exitExamDepartments";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import { buildPageMetadata } from "@shared/lib/seo";

const seo = getCategorySeo("exit-exam");

/** Department exam counts change when encoders publish; refresh hourly. */
export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: seo.title,
  description: seo.description,
  path: categoryPath(seo),
});

export default async function ExamsExitExamPage() {
  // The full index (so slugs match every other page), then only departments
  // with at least one published exam.
  const departments = (await getExitExamIndex()).filter((d) => d.examsCount > 0);
  const totalExams = departments.reduce((sum, d) => sum + d.examsCount, 0);

  const stats = [
    ...(departments.length > 0
      ? [
          { icon: Layers, value: departments.length.toLocaleString("en-US"), label: "Departments" },
          { icon: FileCheck2, value: totalExams.toLocaleString("en-US"), label: "Practice exams" },
        ]
      : []),
    { icon: Target, value: `${EXIT_EXAM_PASS_MARK}%`, label: "Pass mark" },
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-primary-light text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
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

          <div className="mt-8 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider ring-1 ring-white/25">
              <GraduationCap aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
              National exit exam
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              Exit exam questions and answers by department
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              Pick your department to practise past and model exit exams with answers and explanations,
              in study mode or as a timed test.
            </p>
          </div>

          <dl className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map(({ icon: Icon, value, label }) => (
              <div key={label} className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/20 backdrop-blur-sm">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-white/70">
                  <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                  {label}
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#departments"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-primary shadow-lg shadow-black/10 transition hover:bg-white/90"
            >
              Find your department
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </a>
            <Link
              href="/blueprint"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/10"
            >
              See exam blueprints
            </Link>
          </div>
        </div>
      </section>

      <ExitExamHub initialDepartments={departments} />

      <CategorySeoSection seo={seo} hub />
    </>
  );
}
