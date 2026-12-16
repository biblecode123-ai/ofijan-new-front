import Link from "next/link";
import { ArrowRight, BookOpenCheck, ChevronRight, GraduationCap, Map, Route } from "lucide-react";
import {
  type DirectoryFaq,
  type DirectoryGroup,
  type DirectoryStats,
} from "../lib/universityDirectory";

/*
 * Server-rendered parts of /student/universities. They carry the page's
 * crawlable text: the heading, real counts, every university as a link,
 * how this connects to exit exam and GAT preparation, and the FAQ.
 */

export function UniversityDirectoryHero({ stats, groups }: { stats: DirectoryStats; groups: DirectoryGroup[] }) {
  const chips =
    stats.total > 0
      ? [
          { label: "institutions listed", value: stats.total },
          { label: "public universities", value: stats.public },
          { label: "private universities and colleges", value: stats.private },
        ]
      : [];

  return (
    <section className="relative overflow-hidden border-b border-[#594fb6]/10 bg-gradient-to-b from-[#594fb6]/[0.07] via-white to-white">
      <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-10">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-gray-600">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-[#594fb6]">Home</Link>
            </li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-medium text-gray-900">Universities</li>
          </ol>
        </nav>

        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#594fb6]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#463d9a]">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          University directory
        </p>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
          Universities in Ethiopia
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
          A list of Ethiopian public universities, grouped by generation, and private universities and colleges.
          Open any university to see its campuses and what students say about it, then prepare for your
          department&apos;s exit exam on Ofijan.
        </p>

        {chips.length > 0 && (
          <dl className="mt-6 flex flex-wrap gap-3">
            {chips.map((chip) => (
              <div key={chip.label} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 shadow-sm">
                <dt className="sr-only">{chip.label}</dt>
                <dd className="text-sm text-gray-600">
                  <span className="mr-1 text-lg font-bold text-[#594fb6]">{chip.value}</span>
                  {chip.label}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {groups.length > 0 && (
          <nav aria-label="Jump to a group" className="mt-6 flex flex-wrap gap-2">
            {groups.map((group) => (
              <a
                key={group.id}
                href={`#${group.id}`}
                className="rounded-full border border-[#594fb6]/20 bg-white px-3 py-1.5 text-sm font-medium text-[#463d9a] transition-colors hover:border-[#594fb6] hover:bg-[#594fb6] hover:text-white"
              >
                {group.title.replace(" public universities", "").replace("Private universities and colleges", "Private")}
                <span className="ml-1 text-xs opacity-75">({group.universities.length})</span>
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
      <h2 id="all-universities" className="text-xl font-bold text-gray-900 sm:text-2xl">
        All universities, by generation and type
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Public universities are grouped by the generation recorded for them on Ofijan.
      </p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {groups.map((group) => (
          <div
            key={group.id}
            id={group.id}
            className="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5"
          >
            <h3 className="flex items-baseline justify-between gap-2 font-semibold text-gray-900">
              {group.title}
              <span className="text-sm font-normal text-gray-500">{group.universities.length}</span>
            </h3>
            <ul className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2">
              {group.universities.map((uni) => (
                <li key={uni.slug}>
                  {/* At least 24px tall so each name is an easy tap target. */}
                  <Link
                    href={uni.path}
                    className="inline-flex min-h-6 items-center py-0.5 text-sm text-gray-700 underline-offset-2 hover:text-[#594fb6] hover:underline"
                  >
                    {uni.name}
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
    <section aria-labelledby="prepare-exit-exam" className="rounded-2xl bg-[#594fb6] p-6 text-white sm:p-8">
      <h2 id="prepare-exit-exam" className="text-xl font-bold sm:text-2xl">
        Preparing for the exit exam or GAT?
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
        The exit exam is the same for every university, so practice by your department, not by your campus.
      </p>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {PREP_LINKS.map(({ href, title, text, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col rounded-xl bg-white/10 p-4 ring-1 ring-white/20 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300"
          >
            <Icon className="h-5 w-5 text-yellow-300" aria-hidden="true" />
            <span className="mt-2 font-semibold">{title}</span>
            <span className="mt-1 flex-1 text-sm text-white/80">{text}</span>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-white">
              Open
              <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function UniversityFaqSection({ faqs }: { faqs: DirectoryFaq[] }) {
  if (faqs.length === 0) return null;
  return (
    <section aria-labelledby="university-faq">
      <h2 id="university-faq" className="text-xl font-bold text-gray-900 sm:text-2xl">
        Questions students ask
      </h2>
      <div className="mt-4 divide-y divide-gray-200 rounded-2xl border border-gray-200 bg-white">
        {faqs.map((faq) => (
          <details key={faq.question} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-gray-900">
              <h3 className="text-base">{faq.question}</h3>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[#594fb6] transition-transform group-open:rotate-90"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-gray-700">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
