import HomeInteractive from "../components/HomeInteractive";
import AppDownloadPromo from "../components/AppDownloadPromo";
import HomeStudyTips from "../components/HomeStudyTips";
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

  // Keep the small, ranked exam lists at the client boundary. The guest
  // department directory and server-rendered SEO links remain available.
  const byDepartment: Record<string, HomeExam[]> = {};
  for (const exam of homepage.exams) {
    if (exam.department_id == null) continue;
    (byDepartment[String(exam.department_id)] ??= []).push(exam);
  }
  for (const key of Object.keys(byDepartment)) {
    byDepartment[key] = rankFeaturedExams(byDepartment[key], 5);
  }

  return (
    <div className="min-h-screen bg-white">
      <SponsorSlot placement="homepage_top" className="bg-white pt-6" />
      <HomeInteractive
        exams={rankFeaturedExams(homepage.exams, 5)}
        examsByDepartment={byDepartment}
        yearGrid={<HomeYearGrid />}
        departmentsGrid={
          <HomeDepartmentsGrid
            departments={homepage.departments}
            categories={homepage.categories}
            exitExamDepartmentCount={homepage.stats.exitExamDepartmentCount}
            gatDepartmentCount={homepage.stats.gatDepartmentCount}
          />
        }
        departmentsView={
          <>
            <HomeYearGrid />
            <HomeDepartmentsGrid
              departments={homepage.departments}
              categories={homepage.categories}
              exitExamDepartmentCount={homepage.stats.exitExamDepartmentCount}
              gatDepartmentCount={homepage.stats.gatDepartmentCount}
            />
          </>
        }
      />
      <HomeStudyTips />
      <SponsorSlot placement="homepage_middle" className="bg-white py-6" />
      <AppDownloadPromo />
      {/* Server-rendered links remain crawlable independently of hydration. */}
      <HomeSeoSection
        departments={homepage.departments}
        overallQuestionCount={homepage.stats.questionCount}
        overallDepartmentCount={homepage.stats.departmentCount}
        exitExamDepartmentCount={homepage.stats.exitExamDepartmentCount}
        exitExamQuestionCount={homepage.stats.exitExamQuestionCount}
        gatDepartmentCount={homepage.stats.gatDepartmentCount}
        gatQuestionCount={homepage.stats.gatQuestionCount}
      />
      <div className="w-full bg-white px-3 py-8 sm:px-4 sm:py-10 md:px-6 md:py-12 lg:px-8 lg:py-16 xl:px-12 2xl:px-16">
        <HomeTestimonials testimonials={homepage.testimonials} />
      </div>
    </div>
  );
}
