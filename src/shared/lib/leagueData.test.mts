import { test } from "node:test";
import assert from "node:assert/strict";
import { findLeague, leaguesFromResponse } from "./leagueData.ts";

const body = {
  leagues: [
    { id: 1, name: "Bronze", min_xp: 0, tier_order: 1 },
    { id: 2, name: " Silver ", min_xp: "500", tier_order: 2 },
    { id: 3, name: "" },
    { name: "No id" },
  ],
};

test("leaguesFromResponse reads wrapped and bare responses", () => {
  assert.equal(leaguesFromResponse({ data: body }).length, 2);
  assert.equal(leaguesFromResponse(body).length, 2);
  assert.deepEqual(leaguesFromResponse(body)[1], { id: "2", name: "Silver", minXp: 500, tier: 2 });
  assert.deepEqual(leaguesFromResponse(null), []);
});

test("findLeague matches the id as a string", () => {
  assert.equal(findLeague({ data: body }, "1")?.name, "Bronze");
  assert.equal(findLeague({ data: body }, "9"), null);
});
