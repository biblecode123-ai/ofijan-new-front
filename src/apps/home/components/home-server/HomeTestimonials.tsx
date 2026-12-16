import type { HomeTestimonial } from "../../lib/homeTypes";
import ShareStoryButton from "../ShareStoryButton";

/**
 * "What our students say": reviews published by the backend
 * (GET /v1/testimonials/published, fetched server-side in serverApi.ts and
 * filtered in publicTestimonials.ts to Exit Exam and GAT reviews only).
 *
 * Layout: a left column with the heading and the "Share your story" action,
 * and on the right one highlighted review in the brand purple with up to two
 * more beside it. When there are fewer than three reviews, the empty slot
 * becomes an invitation to share one, so the section never pads itself with
 * made-up content. Stars show only when the student gave a rating.
 */

const EXAM_LABEL: Record<HomeTestimonial["exam"], string> = {
  "Exit Exam": "Preparing for the Exit Exam",
  GAT: "Preparing for the GAT",
};

type Tone = "light" | "dark";

function Rating({ value, tone }: { value: number | null; tone: Tone }) {
  if (value === null) return null;
  return (
    <p className="flex items-center gap-0.5 text-sm leading-none" aria-label={`Rated ${value} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={i < value ? "text-gold" : tone === "dark" ? "text-white/30" : "text-line"}
        >
          ★
        </span>
      ))}
    </p>
  );
}

function Byline({ review, tone }: { review: HomeTestimonial; tone: Tone }) {
  const dark = tone === "dark";
  return (
    <figcaption className="flex items-center gap-3">
      {/* The initial is drawn with CSS (from data-initial) rather than as a
          text node, so copied text, crawlers and screen readers read
          "Salah mo", not "SSalah mo". */}
      <span
        aria-hidden="true"
        data-initial={review.studentName.trim().charAt(0).toUpperCase() || "O"}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold before:content-[attr(data-initial)] ${
          dark ? "bg-white text-primary" : "bg-primary/10 text-primary"
        }`}
      />
      <span className="min-w-0">
        <span className={`block truncate text-sm font-semibold ${dark ? "text-white" : "text-ink"}`}>
          {review.studentName}
        </span>{" "}
        <span className={`block truncate text-xs ${dark ? "text-white/80" : "text-ink-soft"}`}>
          {EXAM_LABEL[review.exam]}
        </span>
      </span>
    </figcaption>
  );
}

function HighlightedReview({ review }: { review: HomeTestimonial }) {
  return (
    <figure className="relative flex flex-col gap-6 overflow-hidden rounded-2xl bg-primary p-6 text-white sm:p-8">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 right-4 select-none font-display text-[9rem] leading-none text-white/10"
      >
        &ldquo;
      </span>
      <Rating value={review.rating} tone="dark" />
      <blockquote className="relative max-w-[60ch] font-display text-lg leading-relaxed sm:text-xl">
        <p>&ldquo;{review.testimony}&rdquo;</p>
      </blockquote>
      <Byline review={review} tone="dark" />
    </figure>
  );
}

function Review({ review }: { review: HomeTestimonial }) {
  return (
    <figure className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <Rating value={review.rating} tone="light" />
      <blockquote className="flex-1 text-sm leading-relaxed text-ink sm:text-[0.95rem]">
        <p>&ldquo;{review.testimony}&rdquo;</p>
      </blockquote>
      <Byline review={review} tone="light" />
    </figure>
  );
}

function InviteTile({ first }: { first: boolean }) {
  return (
    <div className="flex flex-col items-start justify-center gap-3 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-5 sm:p-6">
      <p className="font-semibold text-ink">
        {first ? "Be the first to share your story" : "Your story could be here"}
      </p>
      <p className="max-w-prose text-sm leading-relaxed text-ink-soft">
        Tell other students how you prepared for the Exit Exam or the GAT. We
        read every review before it appears here.
      </p>
      <ShareStoryButton variant="outline" text="Share your story" />
    </div>
  );
}

export default function HomeTestimonials({ testimonials }: { testimonials: HomeTestimonial[] }) {
  const [highlighted, ...rest] = testimonials;
  const others = rest.slice(0, 2);
  const showInvite = testimonials.length > 0 && testimonials.length < 3;

  return (
    <section aria-labelledby="home-reviews-heading" className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-4 lg:pt-2">
        <h2 id="home-reviews-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
          What our students say
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
          Reviews from students preparing for the Exit Exam and the GAT on
          Ofijan, in their own words.
        </p>
        {highlighted && !showInvite && (
          <div className="mt-6 hidden lg:block">
            <ShareStoryButton text="Share your story" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-8">
        {highlighted ? (
          <>
            <HighlightedReview review={highlighted} />
            {(others.length > 0 || showInvite) && (
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                {others.map((review) => (
                  <Review key={review.id} review={review} />
                ))}
                {showInvite && <InviteTile first={false} />}
              </div>
            )}
            {!showInvite && (
              <div className="lg:hidden">
                <ShareStoryButton variant="outline" text="Share your story" />
              </div>
            )}
          </>
        ) : (
          <InviteTile first />
        )}
      </div>
    </section>
  );
}
