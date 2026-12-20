import { test } from "node:test";
import assert from "node:assert/strict";
import { climbShare, fromLeague, fromOverall, initials, ladder, medalFor, meIsListed, pageOfRank } from "./standings.ts";

const overall = {
  data: [
    { rank: 1, user_id: 1, name: "Abebe K.", total_xp: 900, quizzes: 6, is_current_user: false },
    { rank: 2, user_id: 2, name: "Hana T.", total_xp: 500, quizzes: 4, is_current_user: false },
    { rank: 3, user_id: 3, name: "Sara Bekele", total_xp: 380, quizzes: 3, is_current_user: true },
    { rank: 4, user_id: 4, name: "Dawit M.", total_xp: 300, awards: 9 },
  ],
  me: { rank: 3, total_xp: 380, quizzes: 3, players: 57 },
  players: 57,
};

test("overall board normalizes rows, me and players", () => {
  const s = fromOverall(overall);
  assert.equal(s.rows.length, 4);
  assert.equal(s.rows[2].isMe, true);
  assert.equal(s.rows[3].quizzes, 9, "older payloads fall back to awards");
  assert.deepEqual(s.me, { rank: 3, xp: 380, quizzes: 3, movement: null });
  assert.equal(s.players, 57);
  assert.equal(fromOverall({ data: [], me: { rank: 0, total_xp: 0 } }).me, null, "rank 0 means no XP yet");
});

test("league board keeps movement", () => {
  const s = fromLeague({
    leaderboard: { data: [{ rank: 1, user_id: 5, name: "A", total_xp: 40, quizzes_completed: 2, movement: 1, is_current_user: true }], total: 12 },
    me: { rank: 1, total_xp: 40, quizzes_completed: 2, movement: 1 },
  });
  assert.equal(s.rows[0].movement, 1);
  assert.equal(s.me?.movement, 1);
  assert.equal(s.players, 12);
  assert.equal(fromLeague({}).rows.length, 0);
});

test("ladder finds who to pass and the gap", () => {
  const l = ladder(fromOverall(overall));
  assert.equal(l.above?.name, "Hana T.");
  assert.equal(l.gapToPass, 121);
  assert.equal(l.below?.name, "Dawit M.");
  assert.equal(l.lead, 80);
  assert.equal(climbShare(l, 380), 40);
});

test("ladder at the top and with no standing", () => {
  const top = fromOverall({ data: [{ rank: 1, user_id: 1, name: "Me", total_xp: 10, is_current_user: true }], me: { rank: 1, total_xp: 10 } });
  const l = ladder(top);
  assert.equal(l.above, null);
  assert.equal(l.gapToPass, null);
  assert.equal(climbShare(l, 10), 100);
  assert.deepEqual(ladder(fromOverall({ data: [] })), { above: null, below: null, gapToPass: null, lead: null });
});

test("small helpers", () => {
  assert.equal(meIsListed(fromOverall(overall)), true);
  assert.equal(medalFor(2), "silver");
  assert.equal(medalFor(4), null);
  assert.equal(initials("Abebe K."), "AK");
  assert.equal(initials("Hanna 🌸"), "H");
  assert.equal(initials(""), "?");
});

test("page info from both boards", () => {
  const o = fromOverall({ ...overall, meta: { current_page: 2, last_page: 6 } });
  assert.equal(o.page, 2);
  assert.equal(o.lastPage, 6);
  assert.equal(fromOverall(overall).lastPage, 1, "older payloads are one page");
  const l = fromLeague({ leaderboard: { data: [], total: 45, current_page: 3, total_pages: 3 } });
  assert.deepEqual([l.page, l.lastPage], [3, 3]);
  assert.equal(pageOfRank(21, 20), 2);
  assert.equal(pageOfRank(20, 20), 1);
  assert.equal(pageOfRank(0, 20), 1);
});
