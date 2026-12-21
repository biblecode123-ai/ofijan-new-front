import Link from "next/link";
import { ArrowDown, BookOpenCheck, GraduationCap, Landmark, MapPin } from "lucide-react";
import type { DirectoryGroup, DirectoryStats, DistanceFacts } from "../lib/universityDirectory";

export default function UniversityDirectoryHeroRedesigned({
  stats,
  groups,
  distance,
  updatedAt,
}: {
  stats: DirectoryStats;
  groups: DirectoryGroup[];
  distance: DistanceFacts;
  updatedAt: Date | null;
}) {
  const updatedLabel = updatedAt
    ? new Intl.DateTimeFormat("en-ET", { dateStyle: "medium", timeZone: "UTC" }).format(updatedAt)
    : null;

  return (
    <section className="relative overflow-hidden border-b border-line bg-[#f5f4ff]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-indigo-200/40 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 sm:pb-14 sm:pt-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
          <ol className="flex items-center gap-2">
            <li><Link href="/" className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-ink">Universities in Ethiopia</li>
          </ol>
        </nav>

        <div className="mt-8 grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/80 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary shadow-sm">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Ethiopia higher education directory
            </div>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Universities in Ethiopia
            </h1>
            <p lang="am" className="mt-3 text-lg font-medium text-ink-soft sm:text-xl">
              በኢትዮጵያ የሚገኙ ዩኒቨርሲቲዎችና ኮሌጆች
            </p>
            <p className="mt-5 max-w-2xl text-base leading-7 text-ink sm:text-lg">
              Explore a searchable list of public and private universities and colleges in Ethiopia.
              Compare institution type, public-university generation, recorded campus details and student reviews,
              then open an institution profile for more information.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#browse" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                Browse universities <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link href="/exams/exit-exam" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-primary/20 bg-white px-5 py-3 text-sm font-bold text-primary transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
                <BookOpenCheck className="h-4 w-4" aria-hidden="true" /> Exit exam preparation
              </Link>
            </div>
            <p className="mt-5 max-w-2xl text-xs leading-5 text-ink-soft">
              Directory information reflects records currently available on Ofijan. Confirm admissions,
              programmes, fees and application deadlines directly with each institution before making a decision.
            </p>
          </div>

          <aside aria-label="University directory overview" className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-xl shadow-indigo-950/5 backdrop-blur sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-ink">Directory overview</h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">Ofijan</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="col-span-2 rounded-2xl bg-primary p-4 text-white">
                <p className="text-sm font-medium text-white/80">Institutions listed</p>
                <p className="mt-1 font-display text-4xl font-extrabold tabular-nums">{stats.total}</p>
                <p className="mt-1 text-xs text-white/75">Public and private universities and colleges</p>
              </div>
              <div className="rounded-2xl bg-[#f2f1ff] p-4">
                <Landmark className="h-5 w-5 text-primary" aria-hidden="true" />
                <p className="mt-3 text-2xl font-bold tabular-nums text-ink">{stats.public}</p>
                <p className="text-xs font-medium text-ink-soft">Public</p>
              </div>
              <div className="rounded-2xl bg-[#fff7e8] p-4">
                <GraduationCap className="h-5 w-5 text-amber-700" aria-hidden="true" />
                <p className="mt-3 text-2xl font-bold tabular-nums text-ink">{stats.private}</p>
                <p className="text-xs font-medium text-ink-soft">Private</p>
              </div>
            </div>
            {distance.counted > 0 && distance.median != null && (
              <div className="mt-3 flex items-start gap-3 rounded-2xl border border-line p-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-ink">Distance from Addis Ababa</p>
                  <p className="mt-0.5 text-xs leading-5 text-ink-soft">
                    Median recorded road distance: <strong className="text-ink">{distance.median} km</strong>
                    {" "}across {distance.counted} public universities.
                  </p>
                </div>
              </div>
            )}
            {updatedLabel && <p className="mt-4 text-xs text-ink-soft">Directory records last updated: {updatedLabel}</p>}
          </aside>
        </div>

        {groups.length > 0 && (
          <nav aria-label="Browse university groups" className="mt-8 flex flex-wrap gap-2">
            {groups.map((group) => (
              <a key={group.id} href={`#${group.id}`} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white bg-white/85 px-4 py-2 text-sm font-semibold text-ink shadow-sm transition hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
                {group.title.replace(" public universities", "").replace("Private universities and colleges", "Private")}
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs tabular-nums text-primary">{group.universities.length}</span>
              </a>
            ))}
          </nav>
        )}

        <nav aria-label="Browse by institution type" className="mt-4 flex flex-wrap gap-2">
          <Link href="/student/universities/public" className="inline-flex min-h-10 items-center rounded-full border border-primary/20 bg-white px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
            Public universities in Ethiopia
          </Link>
          <Link href="/student/universities/private" className="inline-flex min-h-10 items-center rounded-full border border-primary/20 bg-white px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
            Private universities and colleges
          </Link>
        </nav>
      </div>
    </section>
  );
}
