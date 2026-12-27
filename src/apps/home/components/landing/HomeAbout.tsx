import Link from "next/link";
import { ChevronRight } from "lucide-react";
import CountUp from "@shared/components/react-bits/CountUp";
import type { HomepageStats, HomeTestimonial } from "@apps/home/lib/homeTypes";
import { homeTotals } from "@apps/home/lib/homeTotals";

const linkClass =
  "inline-flex min-h-11 items-center gap-1 text-lg font-bold text-primary underline underline-offset-4 hover:text-primary-dark focus-visible:outline-3 focus-visible:outline-gold";

const headingClass = "font-display text-[1.75rem] font-bold leading-tight sm:text-4xl";
const rowClass = "grid gap-3 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16";

/**
 * NGAT, what Ofijan is and its current totals, then real student reviews.
 * Plain server-rendered facts: public/llms.txt sends AI systems to this page
 * for the live totals, so keep them here as text.
 */
export default function HomeAbout({
  stats,
  testimonials,
}: {
  stats: HomepageStats;
  testimonials: HomeTestimonial[];
}) {
  const totals = homeTotals(stats);
  const figures = [
    { label: "Practice questions", value: stats.questionCount },
    { label: "Exit Exam departments", value: stats.exitExamDepartmentCount },
  ].filter((f) => f.value > 0);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <section aria-labelledby="home-ngat" className={rowClass}>
          <h2 id="home-ngat" className={headingClass}>
            NGAT (GAT) practice
          </h2>
          <div>
            <p className="max-w-2xl text-lg leading-relaxed text-ink-soft">
              Applying for postgraduate study? Practise verbal, quantitative and analytical reasoning for the
              National Graduate Admission Test.
            </p>
            <Link href="/exams/gat" className={`mt-2 ${linkClass}`}>
              Practise NGAT questions
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>
        </section>

        <section aria-labelledby="home-about" className={`${rowClass} border-t border-line`}>
          <h2 id="home-about" className={headingClass}>
            What is Ofijan?
          </h2>
          <div>
            <p className="max-w-2xl text-lg leading-relaxed text-ink-soft">
              Ofijan is an Ethiopian exam preparation platform for the university Exit Exam and the NGAT. Students
              practise past and model exams by department, with answers and explanations, in study mode or as a timed
              test.{totals ? ` ${totals}` : ""}
            </p>
            {figures.length > 0 && (
              <dl className="mt-6 flex flex-wrap gap-x-14 gap-y-4">
                {figures.map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-ink-soft">{label}</dt>
                    <dd className="font-display text-4xl font-semibold text-primary sm:text-5xl">
                      <CountUp to={value} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <Link href="/blueprint" className={`mt-5 ${linkClass}`}>
              See what your exam covers
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </Link>
          </div>
        </section>
      </div>

      {testimonials.length > 0 && (
        <section aria-labelledby="home-reviews" className="border-t border-line">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
            <h2 id="home-reviews" className="font-display text-[1.75rem] font-bold leading-tight sm:text-4xl">
              What our students say
            </h2>
            <ul className="mt-5 grid gap-5 lg:grid-cols-3 lg:gap-8">
              {testimonials.map((review) => (
                <li key={review.id}>
                  <figure className="border-l-4 border-gold pl-4">
                    <blockquote className="text-lg leading-relaxed">{review.testimony}</blockquote>
                    <figcaption className="mt-2 text-ink-soft">
                      <span className="font-semibold text-ink">{review.studentName}</span>, {review.exam}
                      {review.rating !== null && `, rated ${review.rating} out of 5`}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
