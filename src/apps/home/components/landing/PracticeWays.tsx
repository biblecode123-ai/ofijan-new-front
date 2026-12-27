import { Check } from "lucide-react";
import SpotlightCard from "@shared/components/react-bits/SpotlightCard";

/** The two ways to take any exam, shown the way they look inside one. */
export default function PracticeWays() {
  return (
    <section aria-labelledby="home-ways" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <h2 id="home-ways" className="font-display text-[1.75rem] font-bold leading-tight sm:text-4xl">
        Two ways to practise every exam
      </h2>
      <div className="mt-6 grid gap-5 sm:mt-9 lg:grid-cols-2 lg:gap-8">
        <SpotlightCard theme="light" spotlightColor="#594fb6" className="flex flex-col p-6 text-ink sm:p-9">
          <h3 className="font-display text-2xl font-semibold">Study</h3>
          <p className="mt-1 text-lg leading-relaxed text-ink-soft">
            See the right answer and why, after each question. Take all the time you need.
          </p>
          <div aria-hidden="true" className="mt-6 flex min-h-[6.5rem] items-center gap-4 rounded-2xl bg-[#e7f5ee] p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0b6b4f] text-white">
              <Check className="h-6 w-6" strokeWidth={3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-[#0b5a43]">Correct</span>
              <span className="mt-2 block h-2 w-full rounded-full bg-[#b9dfcd]" />
              <span className="mt-2 block h-2 w-3/5 rounded-full bg-[#b9dfcd]" />
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard theme="dark" spotlightColor="#8f87ff" className="flex flex-col p-6 text-white sm:p-9" style={INK_CARD}>
          <h3 className="font-display text-2xl font-semibold">Test myself</h3>
          <p className="mt-1 text-lg leading-relaxed text-[#dcd8f7]">
            A timed exam, like the real one. Your score comes at the end.
          </p>
          <div aria-hidden="true" className="mt-auto flex min-h-[6.5rem] flex-col justify-center rounded-2xl bg-white/10 p-4 max-lg:mt-6">
            <span className="flex items-center justify-between font-display text-lg font-semibold tabular-nums">
              <span>12 of 100</span>
              <span className="rounded-full bg-gold px-3 text-ink">1:42:10</span>
            </span>
            <span className="mt-4 block h-3 overflow-hidden rounded-full bg-white/15">
              <span className="block h-full w-[12%] rounded-full bg-gold" />
            </span>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}

const INK_CARD = { "--spotlight-card-surface": "#211c46", "--spotlight-card-shadow": "none" } as React.CSSProperties;
