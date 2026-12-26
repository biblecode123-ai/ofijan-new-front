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
  isGenericDirectoryText,
  isIndexableProfile,
  isSubstantiveProfileText,
  matchProgramsToDepartments,
  universityPath,
  type DirectoryUniversity,
} from "@apps/universities/lib/universityDirectory";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import { buildExitExamDepartmentIndex } from "@shared/lib/exitExamDepartments";
import { getBlueprintDirectoryServer } from "@shared/lib/blueprintServer";
import { getUniversityDirectoryServer, getUniversityServer } from "@apps/universities/lib/universityServer";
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

/** Keep indexed university titles readable and within a practical SERP length. */
function profileTitle(name: string, shortName?: string): string {
  const suffix = " | Ofijan";
  const full = `${name}${suffix}`;
  if (full.length < 60) return full;

  const short = shortName?.trim();
  if (short && `${short}${suffix}`.length < 60) return `${short}${suffix}`;

  const maxNameLength = 60 - suffix.length - 2;
  const shortened = name.slice(0, maxNameLength).replace(/\s+\S*$/, "").trim();
  return `${shortened || name.slice(0, maxNameLength).trim()}…${suffix}`;
}

function kindOf(uni: DirectoryUniversity): string {
  if (uni.type === "private") return "private higher education institution";
  return uni.generation ? `${generationLabel(uni.generation).toLowerCase()} public university` : "public university";
}

/**
 * Exit Exam departments whose name matches a programme recorded for this
 * university, plus whether Ofijan has a blueprint page for that department.
 * Empty when the university has no recorded programmes or the directory is
 * unavailable; the page then keeps its general exit exam links only.
 */
async function matchingDepartmentLinks(uni: DirectoryUniversity) {
  if (uni.programDetails.length === 0) return [];
  try {
    const [home, blueprints] = await Promise.all([
      getHomepageDataServer(),
      getBlueprintDirectoryServer().catch(() => []),
    ]);
    const blueprintIds = new Set(blueprints.map((b) => String(b.id)));
    const departments = buildExitExamDepartmentIndex(home.departments)
      .filter((d) => d.examsCount > 0)
      .map((d) => ({ id: String(d.id), name: d.name, path: d.path }));
    return matchProgramsToDepartments(uni.programDetails.map((p) => p.name), departments)
      .slice(0, 12)
      .map((d) => ({ ...d, blueprintPath: blueprintIds.has(d.id) ? `/blueprint/department/${d.id}` : null }));
  } catch {
    return [];
  }
}

/** Meta description from real fields only. */
function describe(uni: DirectoryUniversity): string {
  const clean = uni.description.replace(/\s+/g, " ").trim();
  if (isSubstantiveProfileText(clean)) {
    return clean.length > 158 ? `${clean.slice(0, 155).replace(/\s+\S*$/, "")}…` : clean;
  }
  const place = [uni.city, uni.region].filter(Boolean).join(", ");
  const facts = [
    place ? `located in ${place}` : null,
    uni.programDetails.length ? `${uni.programDetails.length} academic programme${uni.programDetails.length === 1 ? "" : "s"} recorded` : null,
    uni.campusDetails.length ? `${uni.campusDetails.length} campus location${uni.campusDetails.length === 1 ? "" : "s"} recorded` : null,
    uni.establishedYear ? `established in ${uni.establishedYear}` : null,
  ].filter(Boolean);
  const detail = facts.length ? facts.join("; ") : kindOf(uni);
  const availableSections = [
    uni.programDetails.length ? "recorded academic programmes" : null,
    uni.campusDetails.length ? "campus information" : null,
    uni.website || uni.email || uni.phone ? "contact details" : null,
    uni.reviews > 0 ? "student reviews" : null,
  ].filter(Boolean);
  const extras = availableSections.length ? ` View ${availableSections.join(", ")} on Ofijan.` : " View the institution profile on Ofijan.";
  const generated = `Explore ${uni.name}, a ${kindOf(uni)} in Ethiopia: ${detail}.${extras}`;
  return generated.length > 158 ? `${generated.slice(0, 155).replace(/\s+\S*$/, "")}…` : generated;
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
      title: `${name}: Campuses and Student Reviews`,
      description: `${name} on Ofijan: campuses and student reviews.`,
      path: universityPath(slug),
      noIndex: true,
    });
  }

  const uni = lookup.university;
  return buildPageMetadata({
    // Keep profile titles concise and unique; absoluteTitle prevents the
    // site-wide title template from appending the brand a second time.
    title: profileTitle(uni.name, uni.shortName),
    absoluteTitle: true,
    description: describe(uni),
    image: uni.coverImage ? absoluteUrl(uni.coverImage) : undefined,
    keywords: [
      uni.name,
      uni.shortName,
      uni.city,
      uni.region,
      "Ethiopia university",
      "Ethiopian college",
      ...(uni.programDetails.length ? ["academic programs", ...uni.programDetails.slice(0, 8).map((program) => program.name)] : []),
      ...(uni.campusDetails.length ? ["university campuses"] : []),
      ...(uni.website ? ["official university website"] : []),
    ].filter((value): value is string => Boolean(value)),
    // Numeric URLs (/student/universities/231) point at the readable one.
    path: uni.path,
    // Profiles without sufficient substantive content stay out of search,
    // so Google does not see dozens of near-empty pages.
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
    ...(uni.coverImage ? { image: absoluteUrl(uni.coverImage) } : {}),
    ...(uni.shortName || uni.nameAm ? { alternateName: [uni.shortName, uni.nameAm].filter(Boolean) } : {}),
    ...(address ? { address: { ...address, ...(uni.address ? { streetAddress: uni.address } : {}) } } : {}),
    ...(uni.establishedYear ? { foundingDate: String(uni.establishedYear) } : {}),
    ...(uni.email || uni.phone ? {
      contactPoint: {
        "@type": "ContactPoint",
        ...(uni.email ? { email: uni.email } : {}),
        ...(uni.phone ? { telephone: uni.phone } : {}),
        contactType: "general enquiries",
      },
    } : {}),
    ...(uni.programDetails.length ? {
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Academic programs",
        itemListElement: uni.programDetails.map((program) => ({
          "@type": "Course",
          name: program.name,
          ...(program.description ? { description: program.description } : {}),
        })),
      },
    } : {}),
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
        history: uni.history || undefined,
        mission: uni.mission || undefined,
        vision: uni.vision || undefined,
        general_notes: uni.generalNotes || undefined,
        logo: uni.logo || undefined,
        cover_image: uni.coverImage || undefined,
        short_name: uni.shortName || undefined,
        address: uni.address || undefined,
        email: uni.email || undefined,
        phone: uni.phone || undefined,
        phone_alternative: uni.phoneAlternative || undefined,
        website: uni.website || undefined,
        established_year: uni.establishedYear || undefined,
        campuses: uni.campusDetails.map((campus) => ({
          id: campus.id,
          university_id: Number(uni.id),
          name: campus.name,
          city: campus.city || undefined,
          address: campus.address || undefined,
          description: campus.description || undefined,
          map_url: campus.mapUrl || undefined,
        })),
        programs: uni.programDetails.map((program) => ({
          id: program.id,
          university_id: Number(uni.id),
          campus_id: program.campusId,
          name: program.name,
          college: program.college || undefined,
          degree_level: program.degreeLevel || undefined,
          duration_years: program.durationYears,
          description: program.description || undefined,
          admission_requirements: program.admissionRequirements || undefined,
          is_active: true,
        })),
        city: uni.city || undefined,
        region: uni.region || undefined,
        distance_from_addis: uni.distanceKm ?? undefined,
        campuses_count: uni.campuses,
        programs_count: uni.programsCount,
        students_on_ofijan: uni.ofijanStudents,
        average_rating: uni.averageRating ?? undefined,
        total_reviews: uni.reviews,
        is_active: true,
      }
    : null;

  const departmentLinks = uni ? await matchingDepartmentLinks(uni) : [];
  const directory = uni ? await getUniversityDirectoryServer() : [];
  const relatedUniversities = uni
    ? directory
        .filter((candidate) => candidate.slug !== uni.slug)
        .map((candidate) => ({
          university: candidate,
          score: (uni.region && candidate.region === uni.region ? 2 : 0) + (candidate.type === uni.type ? 1 : 0),
        }))
        .filter((candidate) => candidate.score > 0)
        .sort((a, b) => b.score - a.score || a.university.name.localeCompare(b.university.name))
        .slice(0, 6)
        .map((candidate) => candidate.university)
    : [];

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
      <UniversityDetailPage
        universityId={slug}
        initialUniversity={initialUniversity}
        fallbackName={uni?.name ?? nameFromSlug(slug)}
      />
      {uni && (
        <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8" aria-labelledby="institution-profile">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <article className="space-y-5">
              {uni.description && !isGenericDirectoryText(uni.description) && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
                  <h2 id="institution-profile" className="font-display text-xl font-bold text-ink">About {uni.name}</h2>
                  {uni.nameAm && <p lang="am" className="mt-1 text-sm text-ink-soft">{uni.nameAm}</p>}
                  <p className="mt-3 whitespace-pre-line leading-7 text-ink-soft">{uni.description}</p>
                </section>
              )}
              {uni.history && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
                  <h2 className="font-display text-lg font-bold text-ink">History</h2>
                  <p className="mt-3 whitespace-pre-line leading-7 text-ink-soft">{uni.history}</p>
                </section>
              )}
              {uni.mission && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
                  <h2 className="font-display text-lg font-bold text-ink">Mission</h2>
                  <p className="mt-3 whitespace-pre-line leading-7 text-ink-soft">{uni.mission}</p>
                </section>
              )}
              {uni.vision && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
                  <h2 className="font-display text-lg font-bold text-ink">Vision</h2>
                  <p className="mt-3 whitespace-pre-line leading-7 text-ink-soft">{uni.vision}</p>
                </section>
              )}
              {uni.generalNotes && !isGenericDirectoryText(uni.generalNotes) && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
                  <h2 className="font-display text-lg font-bold text-ink">Additional information</h2>
                  <p className="mt-3 whitespace-pre-line leading-7 text-ink-soft">{uni.generalNotes}</p>
                </section>
              )}
              {departmentLinks.length > 0 && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="institution-departments">
                  <h2 id="institution-departments" className="font-display text-lg font-bold text-ink">Departments and exam practice</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    Exit Exam departments on Ofijan that match programmes recorded for {uni.name}.
                  </p>
                  <ul className="mt-4 divide-y divide-line">
                    {departmentLinks.map((department) => (
                      <li key={department.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                        <Link href={department.path} className="font-semibold text-[#594fb6] hover:underline">
                          {department.name} exit exam practice
                        </Link>
                        {department.blueprintPath && (
                          <Link href={department.blueprintPath} className="text-sm font-semibold text-[#594fb6] hover:underline">
                            {department.name} blueprint
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {uni.programDetails.length > 0 && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="institution-programs">
                  <h2 id="institution-programs" className="font-display text-lg font-bold text-ink">Academic programs</h2>
                  <p className="mt-1 text-sm text-ink-soft">Programs recorded in the Ofijan institution directory. Confirm current availability with the institution.</p>
                  <ul className="mt-4 divide-y divide-line">
                    {uni.programDetails.map((program) => (
                      <li key={program.id} className="py-3 first:pt-0 last:pb-0">
                        <h3 className="font-semibold text-ink">{program.name}</h3>
                        <p className="mt-1 text-sm text-ink-soft">
                          {[program.degreeLevel, program.college, program.durationYears ? `${program.durationYears} years` : ""].filter(Boolean).join(" · ")}
                        </p>
                        {program.description && <p className="mt-2 text-sm leading-6 text-ink-soft">{program.description}</p>}
                        {program.admissionRequirements && <p className="mt-2 text-sm leading-6 text-ink"><span className="font-semibold">Admission:</span> {program.admissionRequirements}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {uni.campusDetails.length > 0 && (
                <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="institution-campuses">
                  <h2 id="institution-campuses" className="font-display text-lg font-bold text-ink">Campuses and locations</h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {uni.campusDetails.map((campus) => (
                      <li key={campus.id} className="rounded-xl bg-surface-subtle p-4">
                        <h3 className="font-semibold text-ink">{campus.name}</h3>
                        {(campus.city || campus.address) && <p className="mt-1 text-sm text-ink-soft">{[campus.city, campus.address].filter(Boolean).join(", ")}</p>}
                        {campus.description && <p className="mt-2 text-sm leading-6 text-ink-soft">{campus.description}</p>}
                        {campus.mapUrl && <a href={campus.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-[#594fb6]">View campus map</a>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </article>
            <aside className="space-y-4">
              <section className="rounded-2xl border border-line bg-white p-5" aria-labelledby="institution-facts">
                <h2 id="institution-facts" className="font-display text-lg font-bold text-ink">Institution facts</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div><dt className="text-ink-soft">Institution type</dt><dd className="mt-1 font-semibold capitalize text-ink">{uni.type}</dd></div>
                  {uni.city && <div><dt className="text-ink-soft">City</dt><dd className="mt-1 font-semibold text-ink">{uni.city}</dd></div>}
                  {uni.region && <div><dt className="text-ink-soft">Region</dt><dd className="mt-1 font-semibold text-ink">{uni.region}</dd></div>}
                  {uni.address && <div><dt className="text-ink-soft">Address</dt><dd className="mt-1 font-semibold text-ink">{uni.address}</dd></div>}
                  {uni.establishedYear && <div><dt className="text-ink-soft">Established</dt><dd className="mt-1 font-semibold text-ink">{uni.establishedYear}</dd></div>}
                  {uni.campuses > 0 && <div><dt className="text-ink-soft">Recorded campuses</dt><dd className="mt-1 font-semibold text-ink">{uni.campuses}</dd></div>}
                  {uni.programsCount > 0 && <div><dt className="text-ink-soft">Active programmes recorded</dt><dd className="mt-1 font-semibold text-ink">{uni.programsCount}</dd></div>}
                </dl>
                <div className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
                  {uni.website && <a href={uni.website} target="_blank" rel="noopener noreferrer" className="block break-all font-semibold text-[#594fb6]">Official website</a>}
                  {uni.email && <a href={`mailto:${uni.email}`} className="block break-all text-ink">{uni.email}</a>}
                  {uni.phone && <a href={`tel:${uni.phone}`} className="block text-ink">{uni.phone}</a>}
                  {uni.phoneAlternative && <a href={`tel:${uni.phoneAlternative}`} className="block text-ink">{uni.phoneAlternative}</a>}
                </div>
              </section>
              {uni.profileSources.length > 0 && (
                <section className="rounded-2xl border border-line bg-white p-5" aria-labelledby="institution-sources">
                  <h2 id="institution-sources" className="font-display text-base font-bold text-ink">Information sources</h2>
                  {uni.profileVerifiedAt && <p className="mt-1 text-xs text-ink-soft">Last checked: {new Date(uni.profileVerifiedAt).toLocaleDateString("en-ET")}</p>}
                  <ul className="mt-3 space-y-2">
                    {uni.profileSources.map((source) => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#594fb6] hover:underline">{source.label}</a>
                        {source.supports && source.supports.length > 0 && (
                          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                            Supports: {source.supports.join(", ")}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </aside>
          </div>
        </section>
      )}
      {uni && relatedUniversities.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8" aria-labelledby="related-universities">
          <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
            <h2 id="related-universities" className="font-display text-xl font-bold text-ink">
              Explore more universities and colleges
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Related institutions from Ofijan&apos;s directory, selected using recorded location and institution type.
            </p>
            <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              {relatedUniversities.map((candidate) => (
                <li key={candidate.slug}>
                  <Link href={candidate.path} className="font-semibold text-[#594fb6] hover:underline">
                    {candidate.name}
                  </Link>
                  {(candidate.city || candidate.region) && (
                    <span className="ml-2 text-xs text-ink-soft">{[candidate.city, candidate.region].filter(Boolean).join(", ")}</span>
                  )}
                </li>
              ))}
            </ul>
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
