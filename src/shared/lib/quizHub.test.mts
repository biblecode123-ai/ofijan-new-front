import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answeredCount,
  answeredQuestionCount,
  answerPayload,
  queueAnswerPayload,
  removeQueuedAnswerPayload,
  attemptSecondsLeft,
  difficultyLabel,
  finishedQuizIds,
  formatQuestionTimer,
  isAnswered,
  leaguesOf,
  moveItem,
  moveItemTo,
  nextQuizOf,
  normalizeMatch,
  orderFor,
  pairsFor,
  publicQuizCards,
  questionSecondsLeft,
  quizAudioUrl,
  quizImageUrl,
  quizTimeLabel,
  restoreSaved,
  reviewOrder,
  reviewPairs,
  setPair,
  streakHeadline,
  toggleSelection,
  videoEmbedSrc,
  xpLines,
  xpTotal,
} from "./quizHub.ts";

test("single choice keeps one answer, multiple choice toggles each", () => {
  assert.deepEqual(toggleSelection("single_choice", [], 3), [3]);
  assert.deepEqual(toggleSelection("single_choice", [3], 4), [4]);
  assert.deepEqual(toggleSelection("single_choice", [3], 3), []);
  assert.deepEqual(toggleSelection("multiple_choice", [3], 4), [3, 4]);
  assert.deepEqual(toggleSelection("multiple_choice", [3, 4], 3), [4]);
});

test("XP lines list correct answers, bonuses and the streak milestone", () => {
  const g = {
    question_xp: 30,
    bonuses: [
      { type: "QUIZ_COMPLETED", label: "Quiz finished", xp: 15 },
      { type: "SPEED_BONUS", label: "Speed bonus", xp: 0 },
      { type: "PERFECT_SCORE", label: "Perfect score", xp: 20 },
    ],
    streak_reward_xp: 50,
    milestone: { name: "3-day streak" },
    total_xp_this_quiz: 115,
  };
  assert.deepEqual(xpLines(g).map((l) => [l.label, l.xp]), [
    ["Correct answers", 30],
    ["Quiz finished", 15],
    ["Perfect score", 20],
    ["Streak milestone: 3-day streak", 50],
  ]);
  assert.equal(xpTotal(g), 115);
});

test("old backends that only send xp_earned still show XP", () => {
  assert.deepEqual(xpLines({ xp_earned: 25 }), [{ key: "XP", label: "Quiz XP", xp: 25 }]);
  assert.equal(xpTotal({ xp_earned: 25 }), 25);
  assert.deepEqual(xpLines(null), []);
});

test("timer counts down from the attempt start and stops at zero", () => {
  const start = "2026-12-20T09:00:00Z";
  const t = Date.parse(start);
  assert.equal(attemptSecondsLeft(start, 600, t + 61_000), 539);
  assert.equal(attemptSecondsLeft(start, 600, t + 700_000), 0);
  assert.equal(attemptSecondsLeft(start, null, t), null);
  assert.equal(attemptSecondsLeft(null, 120, t), 120);
});

test("counts answered questions, leagues and finished quizzes", () => {
  assert.equal(answeredCount([1, 2, 3], { 1: [5], 2: [], 9: [1] }), 1);
  assert.deepEqual(
    leaguesOf([{ league: { id: 2, name: "Grade 12" } }, { league: null }, { league: { id: 1, name: "Bronze" } }, { league: { id: 2, name: "Grade 12" } }]),
    [{ id: 1, name: "Bronze" }, { id: 2, name: "Grade 12" }]
  );
  assert.deepEqual(
    [...finishedQuizIds([{ quiz_id: 4, status: "submitted" }, { quiz_id: 5, status: "in_progress" }, { quiz_id: "6", status: "expired" }])],
    [4, 6]
  );
});

test("true or false keeps one answer like single choice", () => {
  assert.deepEqual(toggleSelection("true_false", [3], 4), [4]);
  assert.deepEqual(toggleSelection("true_false", [4], 4), []);
});

test("a typed answer counts as answered and is sent as answer_text", () => {
  assert.equal(answeredCount([1, 2, 3], { 1: [5] }, { 2: " Paris ", 3: "  " }), 2);
  assert.deepEqual(answerPayload({ id: 2, question_type: "fill_blank" }, {}, { 2: " Paris " }), {
    question_id: 2,
    selected_option_ids: [],
    answer_text: "Paris",
  });
  assert.deepEqual(answerPayload({ id: 2, question_type: "fill_blank" }, {}, {}), { question_id: 2, selected_option_ids: [], answer_text: null });
  assert.deepEqual(answerPayload({ id: 1, question_type: "single_choice" }, { 1: [5] }, {}), { question_id: 1, selected_option_ids: [5] });
});

test("saved answers come back as picks and typed text", () => {
  assert.deepEqual(
    restoreSaved([
      { question_id: "1", selected_option_ids: [5] },
      { question_id: 2, selected_option_ids: [], answer_text: "42" },
    ]),
    { selected: { 1: [5], 2: [] }, typed: { 2: "42" }, pairs: {}, usedMs: {} }
  );
  assert.deepEqual(restoreSaved(undefined), { selected: {}, typed: {}, pairs: {}, usedMs: {} });
});

test("answer payload includes optional elapsed seconds and resume restores elapsed time", () => {
  assert.deepEqual(answerPayload({ id: 1, question_type: "single_choice" }, { 1: [5] }, {}, {}, 12.9), {
    question_id: 1,
    time_taken_seconds: 12,
    selected_option_ids: [5],
  });
  const restored = restoreSaved([{ question_id: 1, selected_option_ids: [5], time_taken_seconds: 34 }]);
  assert.deepEqual(restored.usedMs, { 1: 34_000 });
});

test("pending answer queue keeps the newest edit and ignores stale retry completions", () => {
  const first = { question_id: 7, selected_option_ids: [11] };
  const newer = { question_id: 7, selected_option_ids: [12] };
  const queued = queueAnswerPayload({}, first);
  const updated = queueAnswerPayload(queued, newer);
  assert.deepEqual(updated, { 7: newer });
  assert.equal(removeQueuedAnswerPayload(updated, first), updated);
  assert.deepEqual(removeQueuedAnswerPayload(updated, newer), {});
});

test("quiz images always load from the configured backend", () => {
  const api = "https://2019api.ofijan.com";
  assert.equal(quizImageUrl("standalone-quizzes/ab-12.png", api), "https://2019api.ofijan.com/storage/standalone-quizzes/ab-12.png");
  assert.equal(quizImageUrl("http://2019api.ofijan.com/storage/standalone-quizzes/ab-12.webp", api + "/"), "https://2019api.ofijan.com/storage/standalone-quizzes/ab-12.webp");
  assert.equal(quizImageUrl("data:image/png;base64,AAAA", api), "data:image/png;base64,AAAA");
  assert.equal(quizImageUrl("https://cdn.example.com/x.png", api), "https://cdn.example.com/x.png");
  assert.equal(quizImageUrl("javascript:alert(1)", api), null);
  assert.equal(quizImageUrl("", api), null);
  assert.equal(quizImageUrl(null, api), null);
});

const ordering = { id: 7, question_type: "ordering" as const, options: [{ id: 30 }, { id: 10 }, { id: 20 }] };
const matching = { id: 8, question_type: "matching" as const, options: [{ id: 1 }, { id: 2 }], matches: ["Addis Ababa", "Nairobi"] };

test("an ordering question starts in the order it arrived and always sends every option", () => {
  assert.deepEqual(orderFor(ordering, {}), [30, 10, 20]);
  assert.deepEqual(orderFor(ordering, { 7: [10, 20, 30] }), [10, 20, 30]);
  // A saved order that does not hold exactly these options is ignored.
  assert.deepEqual(orderFor(ordering, { 7: [10, 20] }), [30, 10, 20]);
  assert.deepEqual(orderFor(ordering, { 7: [10, 10, 20] }), [30, 10, 20]);
  assert.deepEqual(orderFor(ordering, { 7: [10, 20, 99] }), [30, 10, 20]);
  assert.deepEqual(answerPayload(ordering, {}, {}), { question_id: 7, selected_option_ids: [30, 10, 20] });
  assert.deepEqual(answerPayload(ordering, { 7: [20, 30, 10] }, {}), { question_id: 7, selected_option_ids: [20, 30, 10] });
  assert.equal(isAnswered(ordering, {}), true);
  assert.equal(isAnswered({ ...ordering, options: [] }, {}), false);
});

test("items move up and down one place and stay inside the list", () => {
  assert.deepEqual(moveItem([1, 2, 3], 1, -1), [2, 1, 3]);
  assert.deepEqual(moveItem([1, 2, 3], 1, 1), [1, 3, 2]);
  assert.deepEqual(moveItem([1, 2, 3], 0, -1), [1, 2, 3]);
  assert.deepEqual(moveItem([1, 2, 3], 2, 1), [1, 2, 3]);
  assert.deepEqual(moveItemTo([1, 2, 3, 4], 0, 2), [2, 3, 1, 4]);
  assert.deepEqual(moveItemTo([1, 2, 3, 4], 3, 0), [4, 1, 2, 3]);
  assert.deepEqual(moveItemTo([1, 2, 3], 5, 0), [1, 2, 3]);
  const before = [1, 2, 3];
  moveItem(before, 0, 1);
  assert.deepEqual(before, [1, 2, 3]);
});

test("matching is answered when every left item has a match, and sends pairs", () => {
  let pairs = setPair({}, 8, 1, "Addis Ababa");
  assert.equal(isAnswered(matching, {}, {}, pairs), false);
  assert.deepEqual(answerPayload(matching, {}, {}, pairs), { question_id: 8, pairs: [{ option_id: 1, match: "Addis Ababa" }] });
  pairs = setPair(pairs, 8, 2, "Nairobi");
  assert.equal(isAnswered(matching, {}, {}, pairs), true);
  assert.deepEqual(answerPayload(matching, {}, {}, pairs), {
    question_id: 8,
    pairs: [
      { option_id: 1, match: "Addis Ababa" },
      { option_id: 2, match: "Nairobi" },
    ],
  });
  // Clearing a choice removes the pair; a match the question does not offer is dropped.
  assert.deepEqual(pairsFor(matching, setPair(pairs, 8, 2, "")), [{ option_id: 1, match: "Addis Ababa" }]);
  assert.deepEqual(pairsFor(matching, { 8: { 1: "Cairo", 2: "Nairobi" } }), [{ option_id: 2, match: "Nairobi" }]);
  assert.equal(answeredQuestionCount([ordering, matching, { id: 9, question_type: "fill_blank" }], {}, { 9: "x" }, pairs), 3);
  assert.equal(answeredQuestionCount([matching, { id: 1, question_type: "single_choice" }], { 1: [] }, {}, {}), 0);
});

test("resume brings back a saved order and saved pairs", () => {
  const restored = restoreSaved([
    { question_id: 7, selected_option_ids: [20, 30, 10] },
    { question_id: "8", selected_option_ids: [], answer_pairs: [{ option_id: "2", match: "Nairobi" }, { option_id: 1, match: "" }] },
  ]);
  assert.deepEqual(restored.selected[7], [20, 30, 10]);
  assert.deepEqual(restored.pairs, { 8: { 2: "Nairobi" } });
  assert.deepEqual(restored.usedMs, {});
  assert.deepEqual(orderFor(ordering, restored.selected), [20, 30, 10]);
});

test("question timer counts down across visits and formats as m:ss", () => {
  const t = 1_000_000;
  assert.equal(questionSecondsLeft(null, 0, t, t), null);
  assert.equal(questionSecondsLeft(30, 0, t, t), 30);
  assert.equal(questionSecondsLeft(30, 0, t, t + 10_500), 20);
  assert.equal(questionSecondsLeft(30, 12_000, t, t + 3_000), 15);
  assert.equal(questionSecondsLeft(30, 40_000, t, t), 0);
  // A clock read just before entering the question never adds time.
  assert.equal(questionSecondsLeft(30, 0, t, t - 900), 30);
  assert.equal(formatQuestionTimer(65), "1:05");
  assert.equal(formatQuestionTimer(9), "0:09");
  assert.equal(formatQuestionTimer(null), "");
});

test("difficulty chips read Easy, Medium or Hard", () => {
  assert.equal(difficultyLabel("easy"), "Easy");
  assert.equal(difficultyLabel("HARD"), "Hard");
  assert.equal(difficultyLabel("medium"), "Medium");
  assert.equal(difficultyLabel(null), null);
  assert.equal(difficultyLabel("expert"), null);
});

test("video embeds are built from a checked id, never from the url", () => {
  assert.equal(videoEmbedSrc({ provider: "youtube", id: "dQw4w9WgXcQ", url: "https://evil.example" }), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  assert.equal(videoEmbedSrc({ provider: "vimeo", id: "76979871" }), "https://player.vimeo.com/video/76979871");
  assert.equal(videoEmbedSrc({ provider: "youtube", id: "short" }), null);
  assert.equal(videoEmbedSrc({ provider: "youtube", id: "dQw4w9WgXc\"" }), null);
  assert.equal(videoEmbedSrc({ provider: "vimeo", id: "12ab45" }), null);
  assert.equal(videoEmbedSrc({ provider: "other", id: "dQw4w9WgXcQ" }), null);
  assert.equal(videoEmbedSrc(null), null);
});

test("question audio loads stored files from the backend and only http(s) or site paths otherwise", () => {
  const api = "https://2019api.ofijan.com/";
  assert.equal(quizAudioUrl("http://2019api.ofijan.com/storage/standalone-quizzes/a-1.mp3", api), "https://2019api.ofijan.com/storage/standalone-quizzes/a-1.mp3");
  assert.equal(quizAudioUrl("standalone-quizzes/a-1.m4a", api), "https://2019api.ofijan.com/storage/standalone-quizzes/a-1.m4a");
  assert.equal(quizAudioUrl("https://cdn.example.com/a.mp3", api), "https://cdn.example.com/a.mp3");
  assert.equal(quizAudioUrl("/audio/a.mp3", api), "/audio/a.mp3");
  assert.equal(quizAudioUrl("//evil.example/a.mp3", api), null);
  assert.equal(quizAudioUrl("/\\evil.example/a.mp3", api), null);
  assert.equal(quizAudioUrl("javascript:alert(1)", api), null);
  assert.equal(quizAudioUrl("", api), null);
});

test("review shows the student's order against the right order", () => {
  const options = [{ id: 20 }, { id: 10 }, { id: 30 }];
  const r = reviewOrder(options, [10, 20, 30]);
  assert.deepEqual(r.yours.map((row) => [row.option.id, row.position, row.inPlace]), [
    [20, 1, false],
    [10, 2, false],
    [30, 3, true],
  ]);
  assert.deepEqual(r.correct?.map((o) => o.id), [10, 20, 30]);
  const hidden = reviewOrder(options, undefined);
  assert.equal(hidden.correct, null);
  assert.deepEqual(hidden.yours.map((row) => row.inPlace), [null, null, null]);
});

test("review marks each pair right or wrong, ignoring case and a trailing full stop", () => {
  const options = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const rows = reviewPairs(
    options,
    [{ option_id: 1, match: "addis ababa." }, { option_id: 2, match: "Cairo" }],
    [{ option_id: 1, match: "Addis Ababa" }, { option_id: 2, match: "Nairobi" }, { option_id: 3, match: "Kampala" }]
  );
  assert.deepEqual(rows.map((r) => [r.option.id, r.given, r.correct, r.isRight]), [
    [1, "addis ababa.", "Addis Ababa", true],
    [2, "Cairo", "Nairobi", false],
    [3, null, "Kampala", false],
  ]);
  assert.deepEqual(reviewPairs(options, [{ option_id: 1, match: "x" }], undefined).map((r) => r.isRight), [null, null, null]);
  assert.equal(normalizeMatch("  Addis   Ababa. "), "addis ababa");
});

test("publicQuizCards reads the paginated public list and skips bad rows", () => {
  const response = {
    success: true,
    data: {
      current_page: 1,
      data: [
        { id: 7, title: " Biology sprint ", description: "", questions_count: 10, duration_seconds: 600, xp_reward: 50, league: { id: 3, name: "Gold" }, ends_at: "2026-12-21T10:00:00Z" },
        { id: 0, title: "No id" },
        { id: 8, title: "" },
        { id: 9, title: "Untimed", questions_count: "4", league: null },
      ],
    },
  };
  assert.deepEqual(publicQuizCards(response), [
    { id: 7, title: "Biology sprint", description: null, questions: 10, durationSeconds: 600, xpReward: 50, league: { id: 3, name: "Gold" }, endsAt: "2026-12-21T10:00:00Z" },
    { id: 9, title: "Untimed", description: null, questions: 4, durationSeconds: null, xpReward: 0, league: null, endsAt: null },
  ]);
});

test("publicQuizCards accepts a bare list, keeps the limit and survives junk", () => {
  const rows = Array.from({ length: 9 }, (_, i) => ({ id: i + 1, title: `Quiz ${i + 1}` }));
  assert.equal(publicQuizCards({ data: rows }).length, 6);
  assert.equal(publicQuizCards({ data: rows }, 2).length, 2);
  assert.deepEqual(publicQuizCards(null), []);
  assert.deepEqual(publicQuizCards({ data: "nope" }), []);
});

test("quizTimeLabel formats a quiz time limit", () => {
  assert.equal(quizTimeLabel(600), "10 min");
  assert.equal(quizTimeLabel(90), "1 min 30 s");
  assert.equal(quizTimeLabel(45), "45 s");
  assert.equal(quizTimeLabel(0), null);
  assert.equal(quizTimeLabel(null), null);
});

test("the Quiz Hub's opening line follows the day streak", () => {
  assert.equal(streakHeadline(null), "Play quizzes, earn XP and climb your league.");
  assert.equal(streakHeadline({ daily_participation_current: 0, played_today: false }), "Play a quiz today to start a streak.");
  assert.equal(streakHeadline({ daily_participation_current: 3, played_today: false }), "Play a quiz today to keep your 3-day streak.");
  assert.equal(streakHeadline({ daily_participation_current: 1, played_today: true }), "Your streak starts today.");
  assert.equal(streakHeadline({ daily_participation_current: 5, played_today: true }), "You've kept your streak going for 5 days.");
});

test("the next quiz is the first one not finished yet", () => {
  const quizzes = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.deepEqual(nextQuizOf(quizzes, new Set([1])), { id: 2 });
  assert.equal(nextQuizOf(quizzes, new Set([1, 2, 3])), null);
  assert.equal(nextQuizOf([], new Set()), null);
});

test("hubLeagues puts my leagues first and reads counts", async () => {
  const { hubLeagues } = await import("./quizHub.ts");
  const res = {
    success: true,
    data: {
      leagues: [
        { id: 1, name: "Bronze", icon: "🥉", tier_order: 1, members_count: 40, quizzes_count: 3 },
        { id: 3, name: "Grade 12 Natural", icon: "", tier_order: 2, members_count: "12", quizzes_count: 5 },
        { id: 4, name: "Old", tier_order: 3, is_active: false },
      ],
      my_memberships: [3],
    },
  };
  const list = hubLeagues(res);
  assert.deepEqual(list.map((l) => l.id), [3, 1]);
  assert.equal(list[0].joined, true);
  assert.equal(list[0].icon, null);
  assert.equal(list[0].members, 12);
  assert.equal(hubLeagues({ data: [{ id: 9, name: "X" }] }, [9])[0].joined, true);
  assert.deepEqual(hubLeagues(null), []);
});
