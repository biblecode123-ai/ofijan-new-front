import { test } from "node:test";
import assert from "node:assert/strict";
import { featuredQuiz, groupQuizzes, leagueProgress, quizMinutes, quizState, windowElapsed } from "./quizSchedule.ts";
import type { QuizEngineQuiz } from "./apiTypes.ts";

function quiz(over: Partial<QuizEngineQuiz>): QuizEngineQuiz {
  return {
    id: "1",
    title: "Quiz",
    duration_minutes: 10,
    duration_seconds: 600,
    starts_at: "2026-12-16T06:00:00Z",
    expires_at: "2026-12-16T18:00:00Z",
    remaining_availability: 3600,
    total_questions: 10,
    availability: "active",
    ...over,
  };
}

test("quizState follows the backend and closes an open quiz when its countdown ends", () => {
  assert.equal(quizState(quiz({})), "open");
  assert.equal(quizState(quiz({ availability: "upcoming" })), "upcoming");
  assert.equal(quizState(quiz({ availability: "expired" })), "closed");
  assert.equal(quizState(quiz({}), 0), "closed");
  // No window: always open, whatever the countdown says.
  assert.equal(quizState(quiz({ expires_at: null, remaining_availability: null }), 0), "open");
});

test("groupQuizzes sorts each group by the time that matters to it", () => {
  const groups = groupQuizzes([
    quiz({ id: "late", expires_at: "2026-12-16T20:00:00Z" }),
    quiz({ id: "soon", expires_at: "2026-12-16T13:00:00Z" }),
    quiz({ id: "always", expires_at: null, remaining_availability: null }),
    quiz({ id: "tomorrow", availability: "upcoming", starts_at: "2026-12-17T06:00:00Z" }),
    quiz({ id: "tonight", availability: "upcoming", starts_at: "2026-12-16T18:00:00Z" }),
    quiz({ id: "old", availability: "expired", expires_at: "2026-12-10T18:00:00Z" }),
    quiz({ id: "recent", availability: "expired", expires_at: "2026-12-15T18:00:00Z" }),
  ]);
  assert.deepEqual(groups.open.map((q) => q.id), ["soon", "late", "always"]);
  assert.deepEqual(groups.upcoming.map((q) => q.id), ["tonight", "tomorrow"]);
  assert.deepEqual(groups.closed.map((q) => q.id), ["recent", "old"]);
  assert.equal(featuredQuiz(groups)?.id, "soon");
  assert.equal(featuredQuiz({ open: [], upcoming: groups.upcoming, closed: [] })?.id, "tonight");
  assert.equal(featuredQuiz({ open: [], upcoming: [], closed: groups.closed }), null);
});

test("windowElapsed uses the window length and the seconds left", () => {
  // 12-hour window, 3 hours left: three quarters gone.
  assert.equal(windowElapsed(quiz({}), 3 * 3600), 0.75);
  assert.equal(windowElapsed(quiz({}), 0), 1);
  assert.equal(windowElapsed(quiz({}), 99 * 3600), 0);
  assert.equal(windowElapsed(quiz({ starts_at: null }), 3600), null);
  assert.equal(windowElapsed(quiz({}), null), null);
});

test("quizMinutes prefers seconds from the backend and never invents a length", () => {
  assert.equal(quizMinutes({ duration_seconds: 90, duration_minutes: 0 }), 2);
  assert.equal(quizMinutes({ duration_seconds: null, duration_minutes: 15 }), 15);
  assert.equal(quizMinutes({ duration_seconds: null, duration_minutes: 0 }), null);
});

test("leagueProgress measures from the current league's floor to the next league", () => {
  const silver = { id: 2, name: "Silver", slug: "silver", tier_order: 2, min_xp: 500 };
  const gold = { id: 3, name: "Gold", slug: "gold", tier_order: 3, min_xp: 1500 };
  assert.deepEqual(
    leagueProgress({ lifetime_xp: 1000, my_league: silver, next_league: gold, xp_to_next_league: 500 }),
    { current: "Silver", next: "Gold", xpToNext: 500, fraction: 0.5 },
  );
  const unranked = leagueProgress({ lifetime_xp: 100, my_league: null, next_league: silver, xp_to_next_league: null });
  assert.equal(unranked?.current, null);
  assert.equal(unranked?.xpToNext, 400);
  assert.equal(unranked?.fraction, 0.2);
  assert.equal(leagueProgress({ lifetime_xp: 9000, my_league: gold, next_league: null, xp_to_next_league: null }), null);
});
