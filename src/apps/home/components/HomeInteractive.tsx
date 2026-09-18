"use client";

import type { ReactNode } from "react";
import type { HomepageViewModel } from "../lib/homeTypes";
import HomeMostAttempted from "./HomeMostAttempted";

interface HomeInteractiveProps {
  data: HomepageViewModel;
  departmentsView: ReactNode;
  modeCards?: ReactNode;
}

/**
 * Data-dependent sections of the homepage (below the hero). The static hero
 * lives in HeroBanner and is rendered outside this component so it prerenders
 * without waiting on the homepage data fetch.
 */
export default function HomeInteractive({
  data,
  departmentsView,
  modeCards,
}: HomeInteractiveProps) {
  return (
    <div className="w-full">
      {/* Sections */}
      <div className="w-full mt-2 sm:mt-4 md:mt-8 px-2 sm:px-4 md:px-6 lg:px-8 relative z-10">
        <div key="most-attempted">
          <HomeMostAttempted exams={data.exams} />
        </div>
        <div key="departments">{departmentsView}</div>
        {modeCards && <div key="modes">{modeCards}</div>}
      </div>
    </div>
  );
}
