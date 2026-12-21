import Link from "next/link";
import type { DirectoryUniversity } from "../lib/universityDirectory";

export default function UniversityTypeDirectoryPage({
  title,
  intro,
  institutions,
  kind,
}: {
  title: string;
  intro: string;
  institutions: DirectoryUniversity[];
  kind: "public" | "private";
}) {
  const count = institutions.length;
  const label = kind === "public"
    ? count === 1 ? "public university" : "public universities"
    : count === 1 ? "private university or college" : "private universities and colleges";
  return (
    <main className="min-h-screen bg-white">
      <section className="border-b border-line bg-mist">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-primary">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/student/universities" className="hover:text-primary">Universities in Ethiopia</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-ink">{kind === "public" ? "Public universities" : "Private universities"}</li>
            </ol>
          </nav>
          <h1 className="mt-7 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-ink-soft sm:text-lg">{intro}</p>
          <p className="mt-4 text-sm font-semibold text-ink">
            {count} {label} currently listed on Ofijan
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/student/universities" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
              Browse all universities
            </Link>
            <Link href={kind === "public" ? "/student/universities/private" : "/student/universities/public"} className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-primary hover:text-primary">
              {kind === "public" ? "Explore private universities" : "Explore public universities"}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14" aria-labelledby="institution-list">
        <h2 id="institution-list" className="font-display text-2xl font-bold text-ink sm:text-3xl">
          {kind === "public" ? "Public universities by name" : "Private universities and colleges by name"}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
          Select an institution to view its Ofijan profile. Confirm admissions, programmes, fees and deadlines with the institution directly.
        </p>
        {institutions.length > 0 ? (
          <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {institutions.map((uni) => (
              <li key={uni.slug}>
                <Link href={uni.path} className="flex h-full min-h-24 flex-col rounded-xl border border-line bg-white p-4 transition hover:border-primary hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
                  <span className="font-semibold text-ink">{uni.name}</span>
                  {uni.nameAm && <span lang="am" className="mt-1 text-sm text-ink-soft">{uni.nameAm}</span>}
                  <span className="mt-2 text-xs text-ink-soft">
                    {[uni.city, uni.region, uni.generation ? `${uni.generation}${uni.generation === 1 ? "st" : uni.generation === 2 ? "nd" : uni.generation === 3 ? "rd" : "th"} generation` : ""].filter(Boolean).join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-xl border border-line p-5 text-sm text-ink-soft">
            The institution directory is temporarily unavailable. Please return to the main directory and try again.
          </p>
        )}
      </section>
    </main>
  );
}
