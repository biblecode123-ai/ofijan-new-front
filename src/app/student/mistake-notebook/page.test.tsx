// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import MistakeNotebookPage from "./page";

const api = vi.hoisted(() => ({
  getMistakeNotebook: vi.fn(),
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

describe("MistakeNotebookPage", () => {
  beforeEach(() => {
    api.getMistakeNotebook.mockResolvedValue({
      success: true,
      data: {
        data: [
          {
            question_id: 501,
            question_text: "Which statement best describes opportunity cost?",
            question_type: "multiple_choice",
            explanation: "Opportunity cost is the value of the next best alternative forgone.",
            options: [
              { option_label: "A", option_text: "The total money spent", is_correct: false },
              { option_label: "B", option_text: "The next best alternative forgone", is_correct: true },
              { option_label: "C", option_text: "The market price", is_correct: false },
            ],
            selected_answer: "The total money spent",
            correct_answer: "The next best alternative forgone",
            topic_name: "Basic Economics",
            exam_id: 77,
            exam_title: "Economics Practice",
            times_wrong: 3,
            last_wrong_at: "2026-12-20T10:00:00Z",
            review_priority: "high",
          },
        ],
        pagination: { current_page: 1, last_page: 1, total: 1 },
        repeat_only: false,
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows the student's wrong answer, correct answer and explanation", async () => {
    render(<MistakeNotebookPage />);

    expect(await screen.findByText("My Mistake Notebook")).toBeInTheDocument();
    expect(screen.getByText("Which statement best describes opportunity cost?")).toBeInTheDocument();
    expect(screen.getByText("The total money spent")).toBeInTheDocument();
    expect(screen.getByText("The next best alternative forgone")).toBeInTheDocument();
    expect(screen.getByText(/Opportunity cost is the value/)).toBeInTheDocument();
    expect(screen.getByText(/Missed 3 times/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /practise this exam/i })).toHaveAttribute("href", "/student/exam/77/select-mode");
  });

  it("requests the repeated-mistake filter when selected", async () => {
    render(<MistakeNotebookPage />);
    await screen.findByText("My Mistake Notebook");

    fireEvent.click(screen.getByRole("button", { name: /repeated mistakes/i }));

    await waitFor(() => expect(api.getMistakeNotebook).toHaveBeenLastCalledWith(1, true));
  });
});
