import HomeInteractive from "../components/HomeInteractive";
import HomeCategoryGrid from "../components/home-server/HomeCategoryGrid";
import HomeDepartmentsGrid from "../components/home-server/HomeDepartmentsGrid";
import HomeModeCards from "../components/home-server/HomeModeCards";
import HomePopularCategories from "../components/home-server/HomePopularCategories";
import HomeTestimonials from "../components/home-server/HomeTestimonials";
import HomeWhySection from "../components/home-server/HomeWhySection";
import HomeFeaturedExams from "../components/HomeFeaturedExams";
import { filterCategoriesForDisplay } from "../lib/normalizeHomeData";
import type { HomepageViewModel } from "../lib/homeTypes";
import { getHomepageDataServer } from "@shared/lib/serverApi";

interface HomePageProps {
  data?: HomepageViewModel;
}

export default async function HomePage({ data: initial }: HomePageProps) {
  const homepage = initial ?? (await getHomepageDataServer());
  const publicCategories = filterCategoriesForDisplay(homepage.categories, false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
        <HomeInteractive
          data={homepage}
          categoriesView={<HomeCategoryGrid categories={publicCategories} />}
          departmentsView={<HomeDepartmentsGrid departments={homepage.departments} />}
          modeCards={<HomeModeCards />}
          featuredExams={<HomeFeaturedExams featured={homepage.exams.slice(0, 8)} />}
          popularCategories={<HomePopularCategories categories={publicCategories} />}
        />
        <HomeWhySection />
        <div className="mt-20">
          <HomeTestimonials testimonials={homepage.testimonials} />
        </div>
      </div>
    </div>
  );
}
