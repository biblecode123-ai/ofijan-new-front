import HomeInteractive from "../components/HomeInteractive";
import AppDownloadPromo from "../components/AppDownloadPromo";
import HomeDepartmentsGrid from "../components/home-server/HomeDepartmentsGrid";
import HomeYearGrid from "../components/home-server/HomeYearGrid";
import HomeTestimonials from "../components/home-server/HomeTestimonials";
import HomeSeoSection from "../components/home-server/HomeSeoSection";
import type { HomeExam, HomepageViewModel } from "../lib/homeTypes";
import { rankFeaturedExams } from "../lib/normalizeHomeData";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import SponsorSlot from "@shared/components/ads/SponsorSlot";

interface HomePageProps {
  data?: HomepageViewModel;
}

export default async function HomePage({ data: initial }: HomePageProps) {
  const homepage = initial ?? (await getHomepageDataServer());

  // No cookies() here: reading the session made the home page render on
  // every request (so `revalidate` did nothing) and stream behind a spinner.
  // The page is now the same for everyone and cached; a signed-in student's
  // own department is picked in the browser from these small per-department
  // lists, in the same card slots, so nothing moves.
  const byDepartment: Record<string, HomeExam[]> = {};
  for (const exam of homepage.exams) {
    if (exam.department_id == null) continue;
    (byDepartment[String(exam.department_id)] ??= []).push(exam);
  }
  for (const key of Object.keys(byDepartment)) {
    byDepartment[key] = rankFeaturedExams(byDepartment[key], 5);
  }

  return (
    <div className="min-h-screen bg-mist">
      {/* Sponsorship slots take no space until an ad is served. */}
      <SponsorSlot placement="homepage_top" className="pt-6" />
      {/* Only the ranked top-5 exams cross the client boundary — the full
          exam list used to be serialized into the RSC payload for a single
          five-card grid, inflating every home-page load. */}
      <HomeInteractive
        exams={rankFeaturedExams(homepage.exams, 5)}
        examsByDepartment={byDepartment}
        yearGrid={<HomeYearGrid />}
        departmentsGrid={<HomeDepartmentsGrid departments={homepage.departments} categories={homepage.categories} />}
        departmentsView={
          <>
            <HomeYearGrid />
            <HomeDepartmentsGrid departments={homepage.departments} categories={homepage.categories} />
          </>
        }
      />
      <SponsorSlot placement="homepage_middle" className="py-6" />
      <AppDownloadPromo />
      {/* These crawlable links and explanations are rendered on the server,
          independently of the interactive department directory above. */}
      <HomeSeoSection departments={homepage.departments} />
      <SponsorSlot placement="homepage_bottom" className="pt-8" />
      <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
        <HomeTestimonials testimonials={homepage.testimonials} />
      </div>
    </div>
  );
}
