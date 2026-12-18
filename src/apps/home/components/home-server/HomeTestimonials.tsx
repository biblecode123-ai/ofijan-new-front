import { Quote, Star } from "lucide-react";
import type { HomeTestimonial } from "../../lib/homeTypes";
import ShareStoryButton from "../ShareStoryButton";

/**
 * "What our students say": reviews published by the backend
 * (GET /v1/testimonials/published, fetched server-side in serverApi.ts and
 * filtered in publicTestimonials.ts to Exit Exam and GAT reviews only).
 *
 * Layout: an editorial review board. The left column holds the heading and
 * the "Share your story" action; the right column shows one lead review on an
 * ink panel with up to two supporting cards. When there are fewer than three
 * reviews, the empty slot becomes an invitation to share one, so the section
 * never pads itself with made-up content. Stars show only when the student
 * gave a rating.
 */

const EXAM_LABEL: Record<HomeTestimonial["exam"], string> = {
  "Exit Exam": "Preparing for the Exit Exam",
  GAT: "Preparing for the GAT",
};

type Tone = "light" | "dark";

function Rating({ value, tone }: { value: number | null; tone: Tone }) {
  if (value === null) return null;
  const empty = tone === "dark" ? "text-white/25" : "text-line";
  return (
    <p
      className="flex items-center gap-1 leading-none"
      aria-label={`Rated ${value} out of 5`}
      role="img"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden="true"
          strokeWidth={0}
          fill="currentColor"
          className={`h-4 w-4 ${i < value ? "text-gold" : empty}`}
        />
      ))}
    </p>
  );
}

function Byline({ review, tone }: { review: HomeTestimonial; tone: Tone }) {
  const dark = tone === "dark";
  return (
    <figcaption className="flex flex-wrap items-center gap-3">
      {/* The initial is drawn with CSS (from data-initial) rather than as a
          text node, so copied text, crawlers and screen readers read
          "Salah mo", not "SSalah mo". */}
      <span
        aria-hidden="true"
        data-initial={review.studentName.trim().charAt(0).toUpperCase() || "O"}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold before:content-[attr(data-initial)] ${
          dark ? "bg-gold text-ink" : "bg-primary/10 text-primary"
        }`}
      />
      <span className="min-w-0">
        <span className={`block truncate text-sm font-semibold ${dark ? "text-white" : "text-ink"}`}>
          {review.studentName}
        </span>{" "}
        <span className={`mt-0.5 block truncate text-xs ${dark ? "text-white/70" : "text-ink-soft"}`}>
          {EXAM_LABEL[review.exam]}
        </span>
      </span>
    </figcaption>
  );
}

function LeadReview({ review }: { review: HomeTestimonial }) {
  return (
    <figure className="relative overflow-hidden rounded-[1.75rem] bg-ink p-7 text-white sm:p-9">
      {/* soft brand glow + faint hairline accents on the ink panel */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/50 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-gold via-gold/40 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -left-10 h-56 w-56 rounded-full border border-white/10"
      />

      <div className="relative flex items-start justify-between gap-4">
        <Rating value={review.rating} tone="dark" />
        <Quote aria-hidden="true" className="h-8 w-8 shrink-0 text-gold" />
      </div>

      <blockquote className="relative mt-6 max-w-[54ch] font-display text-xl leading-snug tracking-[-0.01em] text-white sm:text-2xl">
        <p>&ldquo;{review.testimony}&rdquo;</p>
      </blockquote>

      <div className="relative mt-8 border-t border-white/10 pt-5">
        <Byline review={review} tone="dark" />
      </div>
    </figure>
  );
}

function ReviewCard({ review }: { review: HomeTestimonial }) {
  return (
    <figure className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-white p-6 transition-colors duration-200 hover:border-primary/30">
      <div className="flex items-center justify-between gap-3">
        <Rating value={review.rating} tone="light" />
        <span className="h-1.5 w-6 rounded-full bg-gold" aria-hidden="true" />
      </div>
      <blockquote className="flex-1 text-sm leading-relaxed text-ink sm:text-[0.95rem]">
        <p>&ldquo;{review.testimony}&rdquo;</p>
      </blockquote>
      <div className="border-t border-line pt-4">
        <Byline review={review} tone="light" />
      </div>
    </figure>
  );
}

function InviteTile({ first }: { first: boolean }) {
  return (
    <div
      className={`flex h-full flex-col items-start justify-center gap-4 rounded-2xl border border-dashed border-primary/35 bg-mist p-6 ${
        first ? "sm:p-8" : ""
      }`}
    >
      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-deep">
        <span className="h-px w-6 bg-gold" aria-hidden="true" />
        Your turn
      </span>
      <p className="font-display text-lg font-bold text-ink">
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
    <section
      aria-labelledby="home-reviews-heading"
      className="relative grid gap-8 lg:grid-cols-12 lg:gap-12"
    >
      <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
        <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold-deep">
          <span className="h-px w-7 bg-gold" aria-hidden="true" />
          Student stories
        </p>
        <h2
          id="home-reviews-heading"
          className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-[-0.02em] text-ink sm:text-4xl"
        >
          What our students say
        </h2>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
          Reviews from students preparing for the Exit Exam and the GAT on
          Ofijan, in their own words.
        </p>
        <div className="mt-7 hidden h-px max-w-xs bg-line lg:block" aria-hidden="true" />
        {highlighted && !showInvite && (
          <div className="mt-6 hidden lg:block">
            <ShareStoryButton text="Share your story" />
          </div>
        )}
        <p className="mt-4 hidden max-w-xs text-xs leading-relaxed text-ink-soft/80 lg:block">
          Every review is read by our team before it appears on this page.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-8">
        {highlighted ? (
          <>
            <LeadReview review={highlighted} />
            {(others.length > 0 || showInvite) && (
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                {others.map((review) => (
                  <ReviewCard key={review.id} review={review} />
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
