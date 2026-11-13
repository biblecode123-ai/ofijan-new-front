import { cookies } from "next/headers";
import { getUserBySessionToken } from "@shared/lib/auth/server";
import HomeInteractive from "../components/HomeInteractive";
import HomeDepartmentsGrid from "../components/home-server/HomeDepartmentsGrid";
import HomeYearGrid from "../components/home-server/HomeYearGrid";
import HomeTestimonials from "../components/home-server/HomeTestimonials";
import HomeWhySection from "../components/home-server/HomeWhySection";
import type { HomepageViewModel } from "../lib/homeTypes";
import { rankFeaturedExams } from "../lib/normalizeHomeData";
import { getHomepageDataServer } from "@shared/lib/serverApi";

interface HomePageProps {
  data?: HomepageViewModel;
}

export default async function HomePage({ data: initial }: HomePageProps) {
  const homepage = initial ?? (await getHomepageDataServer());

  const cookieStore = await cookies();
  const token = cookieStore.get("ofijan_token")?.value;
  const user = token ? await getUserBySessionToken(token) : null;
  const departmentId = user?.department_id;

  const filteredExams = departmentId
    ? homepage.exams.filter(
        (e) => String(e.department_id) === String(departmentId)
      )
    : homepage.exams;

  return (
    <div className="min-h-screen bg-mist">
      {/* Only the ranked top-5 exams cross the client boundary — the full
          exam list used to be serialized into the RSC payload for a single
          five-card grid, inflating every home-page load. */}
      <HomeInteractive
        exams={rankFeaturedExams(filteredExams, 5)}
        yearGrid={<HomeYearGrid />}
        departmentsGrid={<HomeDepartmentsGrid departments={homepage.departments} categories={homepage.categories} />}
        departmentsView={
          <>
            <HomeYearGrid />
            <HomeDepartmentsGrid departments={homepage.departments} categories={homepage.categories} />
          </>
        }
      />
      <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
        <HomeWhySection />
        {/* Replace with your actual Google AdSense ad unit slot ID */}
        {/* <div className="my-12 flex justify-center">
          <GoogleAdSense slot="YOUR_AD_UNIT_SLOT_ID" format="auto" responsive={true} />
        </div> */}
        <div className="mt-20">
          <HomeTestimonials testimonials={homepage.testimonials} />
        </div>
      </div>
    </div>
  );
}
