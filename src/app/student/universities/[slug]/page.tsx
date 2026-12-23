import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import JsonLd from "@/components/SEO/JsonLd";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";
import UniversityDetailPage from "@apps/universities/pages/UniversityDetailPage";
import StudentLayout from "@shared/components/StudentLayout";
import {
  UNIVERSITIES_PATH,
  generationLabel,
  isIndexableProfile,
  universityPath,
  type DirectoryUniversity,
} from "@apps/universities/lib/universityDirectory";
import { getUniversityServer } from "@apps/universities/lib/universityServer";
import type { University } from "@apps/universities/lib/universityTypes";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** "addis-ababa-university" -> "Addis Ababa University" (only when the backend can't be reached). */
function nameFromSlug(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Keep branded profile titles concise in search results. */
function profileTitle(name: string): string {
  const suffix = ": University Profile";
  const maxNameLength = 60 - suffix.length;
  const cleanName = name.replace(/\\s+/g, " ").trim();
  return cleanName.length > maxNameLength
    ? `${cleanName.slice(0, maxNameLength - 1).replace(/\\s+\\S*$/, "")}…${suffix}`
    : `${cleanName}${suffix}`;
}

function kindOf(uni: DirectoryUniversity): string {
  if (uni.type === "private") return "private higher education institution";
  return uni.generation ? `${generationLabel(uni.generation).toLowerCase()} public university` : "public university";
}

/** Meta description from real fields only. */
function describe(uni: DirectoryUniversity): string {
  if (uni.description) {
    const clean = uni.description.replace(/\s+/g, " ").trim();
    return clean.length > 158 ? `${clean.slice(0, 155).replace(/\s+\S*$/, "")}…` : clean;
  }
  const place = [uni.city, uni.region].filter(Boolean).join(", ");
  const campuses = uni.campuses > 0 ? ` with ${uni.campuses} campus${uni.campuses === 1 ? "" : "es"}` : "";
  return `${uni.name} is a ${kindOf(uni)} in ${place || "Ethiopia"}${campuses}. See its campuses and student reviews, and prepare for your exit exam on Ofijan.`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lookup = await getUniversityServer(slug);

  if (lookup.status === "missing") notFound();

  if (lookup.status === "unavailable") {
    // Backend unreachable: keep the page working, but don't ask search
    // engines to index a page whose real name we couldn't confirm.
    const name = /^\d+$/.test(slug) ? "University" : nameFromSlug(slug);
    return buildPageMetadata({
      title: profileTitle(name),
      description: `${name} on Ofijan: campuses and student reviews.`,
      path: universityPath(slug),
      noIndex: true,
    });
  }

  const uni = lookup.university;
  return buildPageMetadata({
    title: profileTitle(uni.name),
    description: describe(uni),
    // Numeric URLs (/student/universities/231) point at the readable one.
    path: uni.path,
    // Profiles without a real description stay out of search until they
    // are filled in, so Google doesn't see dozens of near-empty pages.
    noIndex: !isIndexableProfile(uni),
  });
}

function universityJsonLd(uni: DirectoryUniversity) {
  const address =
    uni.city || uni.region
      ? {
          "@type": "PostalAddress",
          ...(uni.city ? { addressLocality: uni.city } : {}),
          ...(uni.region ? { addressRegion: uni.region } : {}),
          addressCountry: "ET",
        }
      : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "CollegeOrUniversity",
    name: uni.name,
    url: absoluteUrl(uni.path),
    ...(uni.description ? { description: uni.description } : {}),
    ...(address ? { address } : {}),
    ...(/^https?:\/\//i.test(uni.website) ? { sameAs: [uni.website] } : {}),
  };
}

export default async function UniversityDetailRoute({ params }: PageProps) {
  const { slug } = await params;
  const lookup = await getUniversityServer(slug);
  if (lookup.status === "missing") notFound();
  const uni = lookup.status === "found" ? lookup.university : null;
  if (uni && slug !== uni.slug) redirect(universityPath(uni.slug));

  // Keep essential profile fields server-rendered. The client component still
  // fetches the full record for interactive tabs, without an empty first render.
  const initialUniversity: University | null = uni
    ? {
        id: Number(uni.id),
        name: uni.name,
        name_am: uni.nameAm || undefined,
        slug: uni.slug,
        institution_type: uni.type,
        generation: uni.generation ? String(uni.generation) : undefined,
        description: uni.description || undefined,
        logo: uni.logo || undefined,
        city: uni.city || undefined,
        region: uni.region || undefined,
        distance_from_addis: uni.distanceKm ?? undefined,
        campuses_count: uni.campuses,
        students_on_ofijan: uni.ofijanStudents,
        average_rating: uni.averageRating ?? undefined,
        total_reviews: uni.reviews,
        is_active: true,
      }
    : null;

  return (
    <StudentLayout>
      {uni && (
        <JsonLd
          data={[
            universityJsonLd(uni),
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Universities", path: UNIVERSITIES_PATH },
              { name: uni.name, path: uni.path },
            ]),
          ]}
        />
      )}
      <UniversityDetailPage universityId={slug} initialUniversity={initialUniversity} />
      {uni?.description && (
        <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8" aria-labelledby="university-about">
          <div className="max-w-4xl rounded-2xl border border-line bg-white p-5 sm:p-7">
            <h2 id="university-about" className="font-display text-xl font-bold text-ink">About {uni.name}</h2>
            {uni.nameAm && <p lang="am" className="mt-1 text-sm text-ink-soft">{uni.nameAm}</p>}
            <p className="mt-3 leading-7 text-ink-soft">{uni.description}</p>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
              <div><dt className="text-ink-soft">Institution type</dt><dd className="mt-1 font-semibold capitalize text-ink">{uni.type}</dd></div>
              {uni.city && <div><dt className="text-ink-soft">City</dt><dd className="mt-1 font-semibold text-ink">{uni.city}</dd></div>}
              {uni.region && <div><dt className="text-ink-soft">Region</dt><dd className="mt-1 font-semibold text-ink">{uni.region}</dd></div>}
              {uni.generation && <div><dt className="text-ink-soft">University generation</dt><dd className="mt-1 font-semibold text-ink">{generationLabel(uni.generation)}</dd></div>}
              {uni.campuses > 0 && <div><dt className="text-ink-soft">Recorded campuses</dt><dd className="mt-1 font-semibold text-ink">{uni.campuses}</dd></div>}
            </dl>
          </div>
        </section>
      )}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8" aria-labelledby="university-exam-prep">
        <div className="rounded-2xl border border-[#594fb6]/15 bg-[#594fb6]/5 p-5 sm:p-6">
          <h2 id="university-exam-prep" className="text-lg font-bold text-gray-900">
            {uni ? `Studying at ${uni.name}?` : "Preparing for the exit exam?"}
          </h2>
          <p className="mt-1 text-sm text-gray-700">
            The exit exam is set nationally for each department, so prepare by department wherever you study.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/exams/exit-exam" className="rounded-xl bg-[#594fb6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4a409d]">
              Exit exam practice
            </Link>
            <Link href="/blueprint" className="rounded-xl border border-[#594fb6]/30 bg-white px-4 py-2 text-sm font-semibold text-[#463d9a] hover:border-[#594fb6]">
              Exam blueprints
            </Link>
            <Link href="/exams/gat" className="rounded-xl border border-[#594fb6]/30 bg-white px-4 py-2 text-sm font-semibold text-[#463d9a] hover:border-[#594fb6]">
              GAT practice
            </Link>
            <Link href={UNIVERSITIES_PATH} className="rounded-xl px-4 py-2 text-sm font-semibold text-gray-700 hover:text-[#594fb6]">
              All universities
            </Link>
          </div>
        </div>
      </section>
    </StudentLayout>
  );
}
