// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import GatReadinessPage from "./page";

const api = vi.hoisted(() => ({
  getGatReadiness: vi.fn(),
}));

vi.mock("@shared/lib/apiClient", () => ({
  apiClient: { student: api },
}));

vi.mock("@shared/components/StudentLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));

describe("GatReadinessPage", () => {
  beforeEach(() => {
    api.getGatReadiness.mockResolvedValue({
      success: true,
      data: {
        attempt_count: 3,
        timed_attempts: 3,
        questions_attempted: 90,
        correct_answers: 72,
        accuracy: 80,
        average_score: 80,
        latest_score: 82,
        score_trend: "improving",
        score_change: 4,
        time_limit_adherence_percentage: 100,
        average_time_used_percentage: 50,
        sections: [
          { section_key: "verbal_reasoning", section_name: "Verbal reasoning", questions_attempted: 30, correct_answers: 21, accuracy: 70, attempt_count: 3 },
          { section_key: "quantitative_reasoning", section_name: "Quantitative reasoning", questions_attempted: 30, correct_answers: 24, accuracy: 80, attempt_count: 3 },
          { section_key: "analytical_reasoning", section_name: "Analytical reasoning", questions_attempted: 30, correct_answers: 27, accuracy: 90, attempt_count: 3 },
        ],
        recent_attempts: [],
        readiness: {
          status: "strong_practice",
          label: "Strong practice performance",
          score: 80,
          reason: "Measured timed GAT practice evidence.",
          minimum_timed_attempts: 3,
          minimum_answered_questions: 30,
          timed_attempts: 3,
          questions_attempted: 90,
        },
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows personal readiness and reasoning-section performance", async () => {
    render(<GatReadinessPage />);

    expect(await screen.findByText("Your NGAT / GAT preparation")).toBeInTheDocument();
    expect(screen.getByText("Strong practice performance")).toBeInTheDocument();
    expect(screen.getByText("Verbal reasoning")).toBeInTheDocument();
    expect(screen.getByText("Quantitative reasoning")).toBeInTheDocument();
    expect(screen.getByText("Analytical reasoning")).toBeInTheDocument();
    expect(screen.getAllByText("80.0%").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /practise gat questions/i })).toHaveAttribute("href", "/exams/gat");
  });
});
