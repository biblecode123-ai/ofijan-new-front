import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { HomepageStats, HomeTestimonial } from "@apps/home/lib/homeTypes";
import { homeTotals } from "@apps/home/lib/homeTotals";

const linkClass =
  "inline-flex min-h-11 items-center gap-1 text-lg font-bold text-primary underline underline-offset-4 hover:text-primary-dark focus-visible:outline-3 focus-visible:outline-gold";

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

  return (
    <>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <section aria-labelledby="home-ngat">
          <h2 id="home-ngat" className="font-display text-2xl font-semibold sm:text-3xl">
            NGAT (GAT) practice
          </h2>
          <p className="mt-2 text-lg leading-relaxed text-ink-soft">
            Applying for postgraduate study? Practise verbal, quantitative and analytical reasoning for the
            National Graduate Admission Test.
          </p>
          <Link href="/exams/gat" className={`mt-2 ${linkClass}`}>
            Practise NGAT questions
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </Link>
        </section>

        <section aria-labelledby="home-about">
          <h2 id="home-about" className="font-display text-2xl font-semibold sm:text-3xl">
            What is Ofijan?
          </h2>
          <p className="mt-2 text-lg leading-relaxed text-ink-soft">
            Ofijan is an Ethiopian exam preparation platform for the university Exit Exam and the NGAT. Students
            practise past and model exams by department, with answers and explanations, in study mode or as a timed
            test.{totals ? ` ${totals}` : ""}
          </p>
          <p className="mt-2">
            <Link href="/blueprint" className={linkClass}>
              See what your exam covers
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </Link>
          </p>
        </section>
      </div>

      {testimonials.length > 0 && (
        <section aria-labelledby="home-reviews" className="border-t border-line">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <h2 id="home-reviews" className="font-display text-2xl font-semibold sm:text-3xl">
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
