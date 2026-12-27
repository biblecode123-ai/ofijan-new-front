import { Check } from "lucide-react";
import { HOME_HEADING, HOME_ROW } from "./homeLayout";
import SpotlightCard from "@shared/components/react-bits/SpotlightCard";

/** The two ways to take any exam, shown the way they look inside one. */
export default function PracticeWays() {
  return (
    <section aria-labelledby="home-ways" className={HOME_ROW}>
      <h2 id="home-ways" className={HOME_HEADING}>
        Two ways to practise every exam
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
        <SpotlightCard
          theme="light"
          spotlightColor="#594fb6"
          className="flex flex-col p-6 text-ink sm:p-8"
          style={FLAT}
        >
          <h3 className="font-display text-2xl font-semibold">Study</h3>
          <p className="mb-6 mt-1 text-lg leading-relaxed text-ink-soft">
            See the right answer and why, after each question. Take all the time you need.
          </p>
          <div aria-hidden="true" className="mt-auto flex min-h-[6.5rem] items-center gap-4 rounded-2xl bg-mist p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0b6b4f] text-white">
              <Check className="h-6 w-6" strokeWidth={3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-[#0b5a43]">Correct</span>
              <span className="mt-2 block h-2 w-full rounded-full bg-[#d9d6ee]" />
              <span className="mt-2 block h-2 w-3/5 rounded-full bg-[#d9d6ee]" />
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard
          theme="light"
          spotlightColor="#594fb6"
          className="flex flex-col p-6 text-ink sm:p-8"
          style={FLAT}
        >
          <h3 className="font-display text-2xl font-semibold">Test myself</h3>
          <p className="mb-6 mt-1 text-lg leading-relaxed text-ink-soft">
            A timed exam, like the real one. Your score comes at the end.
          </p>
          <div
            aria-hidden="true"
            className="mt-auto flex min-h-[6.5rem] flex-col justify-center rounded-2xl bg-mist p-4"
          >
            <span className="flex items-center justify-between font-display text-lg font-semibold tabular-nums">
              <span>12 of 100</span>
              <span className="rounded-full bg-gold px-3 text-ink">1:42:10</span>
            </span>
            <span className="mt-4 block h-3 overflow-hidden rounded-full bg-[#d9d6ee]">
              <span className="block h-full w-[12%] rounded-full bg-primary" />
            </span>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}

const FLAT = { "--spotlight-card-shadow": "none", "--spotlight-card-border": "#e5e3f1" } as React.CSSProperties;
