"use client";

import type { ReactNode } from "react";
import type { HomeExam } from "../lib/homeTypes";
import HomeMostAttempted from "./HomeMostAttempted";
import HomeRealExams from "./HomeRealExams";
import HomeYearGrid from "./home-server/HomeYearGrid";
import { useAuth } from "@shared/contexts/AuthContext";

interface HomeInteractiveProps {
  /** Already ranked and sliced server-side — only these cross the client boundary. */
  exams: HomeExam[];
  /** Top exams per department id, for a signed-in student's own department. */
  examsByDepartment?: Record<string, HomeExam[]>;
  departmentsView: ReactNode;
  yearGrid?: ReactNode;
  departmentsGrid?: ReactNode;
  modeCards?: ReactNode;
}

/**
 * Data-dependent sections of the homepage (below the hero). The static hero
 * lives in HeroBanner and is rendered outside this component so it prerenders
 * without waiting on the homepage data fetch.
 */
export default function HomeInteractive({
  exams: allExams,
  examsByDepartment,
  departmentsView,
  yearGrid,
  departmentsGrid,
  modeCards,
}: HomeInteractiveProps) {
  const { user } = useAuth();
  const departmentId = user?.department_id;
  const ownDepartment = departmentId != null ? examsByDepartment?.[String(departmentId)] : undefined;
  const exams = ownDepartment && ownDepartment.length > 0 ? ownDepartment : allExams;

  return (
    <div className="w-full">
      {/* Sections */}
      <div className="w-full mt-2 sm:mt-4 md:mt-8 px-2 sm:px-4 md:px-6 lg:px-8 relative z-10">
        <div key="most-attempted">
          <HomeMostAttempted exams={exams} />
        </div>
        <div key="real-exams">
          <HomeRealExams exams={exams} />
        </div>
        
        {user ? (
            // Authenticated view - remove departments grid for logged in users
            <div key="authenticated-view">
                {yearGrid}
            </div>
        ) : (
            // Guest view - render only the departments grid
            <div key="departments">{departmentsGrid}</div>
        )}
        
        {/* Add Google AdSense ad unit here if needed - use specific ad unit slot ID */}
        {/* <div className="my-8 flex justify-center">
          <GoogleAdSense slot="YOUR_AD_UNIT_SLOT_ID" format="auto" responsive={true} />
        </div> */}
        {modeCards && <div key="modes">{modeCards}</div>}
      </div>
    </div>
  );
}
