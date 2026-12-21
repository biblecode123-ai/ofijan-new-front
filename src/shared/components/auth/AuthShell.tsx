import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Shared frame for the sign-in and sign-up pages.
 *
 * Desktop: an ink "exam board" panel on the left (logo, headline, what the
 * account gets you, and an illustrative sample question) beside a quiet white
 * form column. Phones: the panel collapses to a compact ink header so the form
 * starts above the fold.
 *
 * Purely presentational: the pages own every field, handler and API call.
 */
interface AuthShellProps {
  /** Short line above the headline in the side panel. */
  eyebrow: ReactNode;
  /** Side-panel headline (desktop). */
  asideTitle: string;
  /** Side-panel supporting sentence (desktop). */
  asideBody: string;
  /** Three or so short benefits shown with gold ticks (desktop). */
  points: string[];
  /** Form heading, e.g. "Welcome back". */
  title: string;
  /** One line under the form heading. */
  subtitle: string;
  children: ReactNode;
  /** "Don't have an account? …" row under the form. */
  footer: ReactNode;
}

export default function AuthShell({
  eyebrow,
  asideTitle,
  asideBody,
  points,
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-mist text-ink lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* ── Side panel (desktop) ─────────────────────────────────────── */}
      <aside className="relative hidden overflow-hidden bg-ink text-white lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12 xl:px-16">
        <ExamGrid />
        <div className="absolute inset-x-0 top-0 h-1 bg-gold" aria-hidden="true" />

        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3" aria-label="Ofijan home">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
              <Image src="/images/olml.png" alt="" width={30} height={30} className="object-contain" priority />
            </span>
            <span className="font-display text-2xl font-bold tracking-tight">Ofijan</span>
          </Link>

          <div className="mt-14 max-w-md">
            <p className="text-sm font-semibold text-gold">{eyebrow}</p>
            <h2 className="mt-3 font-display text-[2.1rem] font-bold leading-[1.15] text-white xl:text-[2.5rem]">
              {asideTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/70">{asideBody}</p>

            <ul className="mt-8 space-y-3">
              {points.map((point) => (
                <li key={point} className="flex items-start gap-3 text-[0.95rem] text-white/85">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <SampleQuestion />
      </aside>

      {/* ── Form column ──────────────────────────────────────────────── */}
      <div className="flex flex-col">
        {/* Phone/tablet header: the panel's identity in one compact strip */}
        <div className="relative overflow-hidden bg-ink px-5 pb-16 pt-7 text-white lg:hidden">
          <ExamGrid />
          <div className="absolute inset-x-0 top-0 h-1 bg-gold" aria-hidden="true" />
          <div className="relative mx-auto max-w-md">
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Ofijan home">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white">
                <Image src="/images/olml.png" alt="" width={24} height={24} className="object-contain" priority />
              </span>
              <span className="font-display text-xl font-bold tracking-tight">Ofijan</span>
            </Link>
            <p className="mt-5 text-sm font-semibold text-gold">{eyebrow}</p>
          </div>
        </div>

        <div className="flex flex-1 items-start justify-center px-4 pb-10 sm:px-6 lg:items-center lg:px-10 lg:py-12">
          <div className="relative -mt-10 w-full max-w-md rounded-2xl border border-line bg-white px-5 py-7 shadow-[0_1px_2px_rgba(33,28,70,0.05),0_18px_40px_-20px_rgba(33,28,70,0.25)] sm:px-8 sm:py-9 lg:mt-0 lg:max-w-[26rem] lg:border-0 lg:bg-transparent lg:px-0 lg:py-0 lg:shadow-none">
            <header className="mb-7">
              <h1 className="font-display text-[1.65rem] font-bold leading-tight text-ink sm:text-3xl">{title}</h1>
              <p className="mt-2 text-[0.95rem] text-ink-soft">{subtitle}</p>
            </header>

            {children}

            <div className="mt-7 border-t border-line pt-5 text-center text-sm text-ink-soft">{footer}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Faint exam-paper grid — the motif carried through the app. */
function ExamGrid() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.07]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
      aria-hidden="true"
    />
  );
}

/**
 * An illustrative practice card (not real data): shows what studying on
 * Ofijan looks like without inventing numbers or claims.
 */
function SampleQuestion() {
  const options = [
    { key: "A", text: "Stack" },
    { key: "B", text: "Queue", correct: true },
    { key: "C", text: "Binary tree" },
    { key: "D", text: "Hash table" },
  ];
  return (
    <div className="relative mt-12 max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm" aria-hidden="true">
      <div className="flex items-center justify-between text-xs text-white/55">
        <span className="font-semibold uppercase tracking-[0.14em]">Sample question</span>
        <span>Exit Exam practice</span>
      </div>
      <p className="mt-3 text-[0.95rem] font-semibold leading-snug text-white">
        Which data structure serves items in first-in, first-out order?
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {options.map((o) => (
          <div
            key={o.key}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
              o.correct ? "border-gold/60 bg-gold/15 text-white" : "border-white/10 text-white/70"
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                o.correct ? "bg-gold text-ink" : "bg-white/10 text-white/70"
              }`}
            >
              {o.key}
            </span>
            {o.text}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-white/55">Instant feedback on every answer you give.</p>
    </div>
  );
}
