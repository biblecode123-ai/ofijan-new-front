import type { HomeTestimonial } from "../../lib/homeTypes";
import { Quote } from "lucide-react";
import ShareStoryButton from "../ShareStoryButton";

/**
 * "What Our Students Say" — testimonials published by the backend
 * (GET /v1/testimonials/published, fetched server-side in serverApi.ts and
 * normalized in normalizeHomeData.ts). When the backend has no published
 * testimonials yet, the section shows an invitation to share one instead of
 * an empty grid.
 *
 * Responsive grid: 1 col mobile → 2 sm → 3 md → 4 xl.
 * Cards use subtle shadows and refined quote styling.
 */
export default function HomeTestimonials({ testimonials }: { testimonials: HomeTestimonial[] }) {
  return (
    <div className="rounded-2xl p-6 sm:p-8 border border-line bg-white shadow-sm">
      <div className="text-center mb-8 sm:mb-10">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          What our students say
        </h2>
        <p className="text-ink-soft max-w-2xl mx-auto text-sm sm:text-base">
          Real stories from students who prepared for their exams on Ofijan.
        </p>
      </div>

      {testimonials.length === 0 ? (
        /* Empty state: an invitation, not an apology. The backend has no
           published testimonials yet — point students at the form. */
        <div className="text-center py-8">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Quote className="w-6 h-6 text-primary" />
          </div>
          <p className="text-ink-soft max-w-md mx-auto mb-5">
            No student stories have been published yet. Be the first — your
            experience could help the next student prepare.
          </p>
          <ShareStoryButton text="Share your story" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {testimonials.map((testimonial) => (
              <figure
                key={testimonial.id}
                className="rounded-xl p-5 border border-line bg-mist/60 flex flex-col shadow-sm hover:shadow-md hover:shadow-primary/6 transition-all duration-200"
              >
                <div className="flex items-center gap-0.5 mb-3" aria-label={`Rated ${testimonial.rating} out of 5`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <span
                      key={i}
                      className={i < testimonial.rating ? "text-gold" : "text-line"}
                      aria-hidden="true"
                    >
                      ★
                    </span>
                  ))}
                </div>
                <blockquote className="text-ink text-sm leading-relaxed flex-1">
                  &ldquo;{testimonial.testimony}&rdquo;
                </blockquote>
                <figcaption className="flex items-center gap-3 mt-4 pt-4 border-t border-line">
                  <div className="w-9 h-9 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-primary font-bold text-sm" aria-hidden="true">
                      {testimonial.studentName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink text-sm truncate">{testimonial.studentName}</p>
                    <p className="text-ink-soft text-xs truncate">{testimonial.title}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-8 text-center pt-4 border-t border-line/60 flex justify-center">
            <ShareStoryButton variant="outline" text="Share your experience" />
          </div>
        </>
      )}
    </div>
  );
}
