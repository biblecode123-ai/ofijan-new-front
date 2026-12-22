// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import StudyPlanProgress from "./StudyPlanProgress";

const api = vi.hoisted(() => ({
  getCurrentStudyPlan: vi.fn(),
  getAdaptiveSummary: vi.fn(),
  replanStudyPlan: vi.fn(),
}));

vi.mock("../studyPlanApi", () => ({ studyPlanApi: api }));

beforeEach(() => {
  api.getCurrentStudyPlan.mockResolvedValue({
    plan: {
      id: 41,
      department_name: "Computer Science",
      exam_date: "2027-06-30",
      targets: [],
      selected_courses: [],
    },
    tasks: [],
  });
  api.getAdaptiveSummary.mockResolvedValue({
    questions_attempted: 30,
    assessed_topics: 1,
    weak_topic_count: 0,
    blueprint_course_weights: {},
    course_readiness: {},
    readiness: {
      status: "insufficient_evidence",
      label: "Building practice evidence",
      score: null,
      coverage_percentage: 100,
      assessed_topics: 1,
      total_topics: 1,
      questions_attempted: 30,
      timed_attempts: 0,
      minimum_timed_attempts: 3,
      reason: "Complete at least three completed timed Test-mode attempts.",
    },
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("StudyPlanProgress readiness", () => {
  it("shows the backend evidence requirements instead of inventing a readiness score", async () => {
    render(<StudyPlanProgress />);

    expect(await screen.findByText("Practice readiness signal")).toBeInTheDocument();
    expect(screen.getByText("Not scored")).toBeInTheDocument();
    expect(screen.getByText("0/3")).toBeInTheDocument();
    expect(screen.getByText(/at least three completed timed Test-mode attempts/i)).toBeInTheDocument();
    expect(screen.getByText(/not a guaranteed exam result or pass probability/i)).toBeInTheDocument();
  });
  it("shows a measured practice score when the backend confirms enough evidence", async () => {
    api.getAdaptiveSummary.mockResolvedValueOnce({
      questions_attempted: 90,
      assessed_topics: 8,
      weak_topic_count: 1,
      blueprint_course_weights: {},
      course_readiness: {},
      readiness: {
        status: "strong_practice",
        label: "Strong practice performance",
        score: 82.5,
        mock_average_score: 84,
        coverage_percentage: 75,
        assessed_topics: 8,
        total_topics: 10,
        questions_attempted: 90,
        timed_attempts: 3,
        minimum_timed_attempts: 3,
        reason: "Measured blueprint-weighted topic practice and timed Test-mode evidence.",
      },
    });

    render(<StudyPlanProgress />);

    expect(await screen.findByText("82.5%")).toBeInTheDocument();
    expect(screen.getByText("Strong practice performance")).toBeInTheDocument();
    expect(screen.getByText("3/3")).toBeInTheDocument();
  });

});
