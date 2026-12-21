import Link from "next/link";
import { BookOpenCheck, ChevronRight, Map, Route } from "lucide-react";
import {
  type DirectoryFaq,
  type DirectoryGroup,
  type DirectoryStats,
  type DirectoryUniversity,
  type DistanceFacts,
} from "../lib/universityDirectory";

/*
 * Server-rendered parts of /student/universities. They carry the page's
 * crawlable text: the heading, real counts, every university as a link,
 * how this connects to exit exam and GAT preparation, and the FAQ.
 */

interface Dot {
  slug: string;
  left: number;
  row: number;
  type: "public" | "private";
  title: string;
}

/**
 * Lay the universities out along a 0..scale km line; dots that would overlap
 * stack upwards (a simple beeswarm). Positions are percentages, so the strip
 * scales with the page.
 */
function placeDots(list: DirectoryUniversity[], scale: number): { dots: Dot[]; rows: number } {
  const sorted = list
    .filter((u) => u.distanceKm != null)
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  const lastInRow: number[] = [];
  const dots: Dot[] = [];
  const GAP = 1.3; // percent of the width a dot needs
  for (const u of sorted) {
    const left = Math.min(100, ((u.distanceKm ?? 0) / scale) * 100);
    let row = lastInRow.findIndex((x) => left - x >= GAP);
    if (row === -1) {
      row = lastInRow.length;
      lastInRow.push(left);
    } else {
      lastInRow[row] = left;
    }
    dots.push({ slug: u.slug, left, row, type: u.type, title: `${u.name}: ${u.distanceKm} km` });
  }
  return { dots, rows: lastInRow.length };
}

/** Every university with a recorded distance, placed by its distance from Addis Ababa. */
function DistanceStrip({ list, facts }: { list: DirectoryUniversity[]; facts: DistanceFacts }) {
  if (facts.counted < 5 || !facts.farthest || !facts.nearest) return null;
  const scale = Math.max(200, Math.ceil((facts.farthest.distanceKm ?? 0) / 200) * 200);
  const { dots, rows } = placeDots(list, scale);
  const ticks = Array.from({ length: scale / 200 + 1 }, (_, i) => i * 200);
  const ROW = 13;

  return (
    <figure className="mt-10 rounded-2xl border border-line bg-white px-4 pb-4 pt-5 sm:px-6 sm:pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-lg font-bold text-ink">How far from Addis Ababa?</h2>
        <p className="flex items-center gap-4 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-primary" />
            Public
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-gold" />
            Private
          </span>
        </p>
      </div>

      <div aria-hidden="true" className="relative mt-5 mr-2" style={{ height: rows * ROW + 8 }}>
        {dots.map((d) => (
          <span
            key={d.slug}
            title={d.title}
            className={`absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full ring-2 ring-white ${
              d.type === "private" ? "bg-gold" : "bg-primary"
            }`}
            style={{ left: `${d.left}%`, bottom: d.row * ROW }}
          />
        ))}
      </div>
      <div aria-hidden="true" className="relative mr-2 border-t border-ink/20">
        {ticks.map((km) => (
          <span
            key={km}
            className="absolute top-0 flex -translate-x-1/2 flex-col items-center text-xs tabular-nums text-ink-soft"
            style={{ left: `${(km / scale) * 100}%` }}
          >
            <span className="h-1.5 w-px bg-ink/30" />
            <span className="mt-1 whitespace-nowrap">{km === 0 ? "Addis Ababa" : `${km} km`}</span>
          </span>
        ))}
        <span className="block h-7" />
      </div>

      <figcaption className="mt-3 text-sm leading-relaxed text-ink-soft">
        Each dot is one of the {facts.counted} institutions with a recorded distance. Half are within{" "}
        {facts.median} km of Addis Ababa; the farthest is {facts.farthest.name}, {facts.farthest.distanceKm} km
        away.
      </figcaption>
    </figure>
  );
}

export function UniversityDirectoryHero({
  stats,
  groups,
  list,
  distance,
}: {
  stats: DirectoryStats;
  groups: DirectoryGroup[];
  list: DirectoryUniversity[];
  distance: DistanceFacts;
}) {
  return (
    <section className="border-b border-line bg-mist">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-primary">Home</Link>
            </li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-medium text-ink">Universities</li>
          </ol>
        </nav>

        <div className="mt-8 max-w-3xl">
          <h1 className="font-display text-[2rem] font-extrabold leading-[1.1] text-ink sm:text-5xl">
            Universities in Ethiopia
          </h1>
          <p lang="am" className="mt-3 text-lg text-ink-soft">
            በኢትዮጵያ የሚገኙ ዩኒቨርሲቲዎችና ኮሌጆች
          </p>
          <p className="mt-5 text-base leading-relaxed text-ink sm:text-lg">
            {stats.total > 0 ? (
              <>
                Ofijan lists <strong className="font-semibold">{stats.total}</strong> Ethiopian universities and
                colleges: <strong className="font-semibold">{stats.public}</strong> public universities, grouped by
                the generation they opened in, and <strong className="font-semibold">{stats.private}</strong> private
                universities and colleges.
              </>
            ) : (
              <>Ethiopian public universities, grouped by generation, and private universities and colleges.</>
            )}{" "}
            Open any of them to see its campuses, its distance from Addis Ababa and what students say about it.
          </p>
        </div>

        <DistanceStrip list={list} facts={distance} />

        {groups.length > 0 && (
          <nav aria-label="Jump to a group" className="mt-6 flex flex-wrap gap-2">
            {groups.map((group) => (
              <a
                key={group.id}
                href={`#${group.id}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-medium text-ink transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                {group.title.replace(" public universities", "").replace("Private universities and colleges", "Private")}
                <span className="text-ink-soft tabular-nums">{group.universities.length}</span>
              </a>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}

export function UniversityGenerationIndex({ groups }: { groups: DirectoryGroup[] }) {
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby="all-universities" className="scroll-mt-24">
      <h2 id="all-universities" className="font-display text-2xl font-bold text-ink sm:text-3xl">
        Every university, by generation and type
      </h2>
      <p className="mt-1.5 max-w-2xl text-ink-soft">
        Public universities are grouped by the generation they opened in. Distances are road distances from Addis
        Ababa as recorded on Ofijan.
      </p>
      <div className="mt-8 space-y-10">
        {groups.map((group) => (
          <div
            key={group.id}
            id={group.id}
            className="grid scroll-mt-24 gap-3 lg:grid-cols-[14rem_1fr] lg:gap-10"
          >
            <h3 className="lg:pt-1">
              <span className="block font-display text-lg font-bold leading-snug text-ink">{group.title}</span>
              <span className="text-sm text-ink-soft">
                {group.universities.length} institution{group.universities.length === 1 ? "" : "s"}
              </span>
            </h3>
            <ul className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
              {group.universities.map((uni) => (
                <li key={uni.slug} className="border-b border-line/80">
                  <Link
                    href={uni.path}
                    className="group flex min-h-11 items-baseline justify-between gap-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    <span className="text-[0.95rem] text-ink group-hover:text-primary group-hover:underline group-hover:underline-offset-2">
                      {uni.name}
                    </span>
                    {uni.distanceKm != null && (
                      <span className="shrink-0 text-xs tabular-nums text-ink-soft">{uni.distanceKm} km</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

const PREP_LINKS = [
  {
    href: "/exams/exit-exam",
    title: "Exit exam practice by department",
    text: "Past papers and model exams with answers, organised by department.",
    icon: BookOpenCheck,
  },
  {
    href: "/blueprint",
    title: "Exit exam blueprints",
    text: "See which courses your department's exit exam covers.",
    icon: Map,
  },
  {
    href: "/exams/gat",
    title: "GAT preparation",
    text: "Practice for the Graduate Admission Test before applying for a master's programme.",
    icon: Route,
  },
];

export function UniversityExamPrepLinks() {
  return (
    <section aria-labelledby="prepare-exit-exam" className="rounded-2xl bg-primary p-6 text-white sm:p-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-12">
        <div>
          <h2 id="prepare-exit-exam" className="font-display text-2xl font-bold sm:text-3xl">
            Same exam, wherever you study
          </h2>
          <p className="mt-3 leading-relaxed text-white/85">
            The exit exam is set nationally for each department, so students at every university sit the same one.
            Practise by your department, not by your campus.
          </p>
        </div>
        <ul className="grid gap-3 md:grid-cols-3">
          {PREP_LINKS.map(({ href, title, text, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex h-full flex-col rounded-xl bg-white/10 p-4 ring-1 ring-white/20 transition-colors hover:bg-white/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
                <span className="mt-3 font-semibold">{title}</span>
                <span className="mt-1 text-sm leading-relaxed text-white/80">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function UniversityFaqSection({ faqs }: { faqs: DirectoryFaq[] }) {
  if (faqs.length === 0) return null;
  return (
    <section aria-labelledby="university-faq" className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-10">
      <h2 id="university-faq" className="font-display text-2xl font-bold text-ink sm:text-3xl lg:text-2xl">
        Questions students ask
      </h2>
      <div className="divide-y divide-line border-y border-line">
        {faqs.map((faq) => (
          <details key={faq.question} className="group py-4 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
              <h3 className="text-base font-semibold text-ink">{faq.question}</h3>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-90 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
