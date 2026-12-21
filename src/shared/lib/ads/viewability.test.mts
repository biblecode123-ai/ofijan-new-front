import { test } from "node:test";
import assert from "node:assert/strict";
import { initialViewability, nextViewability, type ViewabilityEvent, type ViewabilityState } from "./viewability.ts";

function run(events: ViewabilityEvent[], start: ViewabilityState = initialViewability()) {
  let state = start;
  let fires = 0;
  let lastCheck: number | null = null;
  for (const e of events) {
    const r = nextViewability(state, e);
    state = r.state;
    if (r.fire) fires++;
    lastCheck = r.checkInMs;
  }
  return { state, fires, lastCheck };
}

test("fires after 1s at >=50% visible", () => {
  const r = run([
    { type: "ratio", ratio: 0.6, now: 0 },
    { type: "tick", now: 999 },
    { type: "tick", now: 1000 },
  ]);
  assert.equal(r.fires, 1);
  assert.equal(r.state.fired, true);
});

test("asks for a check at the remaining time", () => {
  const first = nextViewability(initialViewability(), { type: "ratio", ratio: 1, now: 100 });
  assert.equal(first.fire, false);
  assert.equal(first.checkInMs, 1000);
  const later = nextViewability(first.state, { type: "ratio", ratio: 0.8, now: 400 });
  assert.equal(later.checkInMs, 700);
});

test("below 50% never fires", () => {
  const r = run([
    { type: "ratio", ratio: 0.49, now: 0 },
    { type: "tick", now: 5000 },
  ]);
  assert.equal(r.fires, 0);
});

test("dropping below 50% restarts the continuous second", () => {
  const r = run([
    { type: "ratio", ratio: 0.7, now: 0 },
    { type: "ratio", ratio: 0.2, now: 800 },
    { type: "ratio", ratio: 0.7, now: 900 },
    { type: "tick", now: 1500 },
  ]);
  assert.equal(r.fires, 0);
  const r2 = run([
    { type: "ratio", ratio: 0.7, now: 0 },
    { type: "ratio", ratio: 0.2, now: 800 },
    { type: "ratio", ratio: 0.7, now: 900 },
    { type: "tick", now: 1900 },
  ]);
  assert.equal(r2.fires, 1);
});

test("a hidden tab pauses and restarts the timer", () => {
  const r = run([
    { type: "ratio", ratio: 1, now: 0 },
    { type: "page", visible: false, now: 500 },
    { type: "tick", now: 1200 },
    { type: "page", visible: true, now: 1300 },
    { type: "tick", now: 2000 },
  ]);
  assert.equal(r.fires, 0);
  const r2 = run([...[
    { type: "ratio", ratio: 1, now: 0 },
    { type: "page", visible: false, now: 500 },
    { type: "page", visible: true, now: 1300 },
  ] as ViewabilityEvent[], { type: "tick", now: 2300 }]);
  assert.equal(r2.fires, 1);
});

test("starting while the tab is hidden waits for it to show", () => {
  const r = run([
    { type: "ratio", ratio: 1, now: 0 },
    { type: "tick", now: 2000 },
  ], initialViewability(false));
  assert.equal(r.fires, 0);
});

test("fires only once per item until reset", () => {
  const r = run([
    { type: "ratio", ratio: 1, now: 0 },
    { type: "tick", now: 1000 },
    { type: "ratio", ratio: 0, now: 1100 },
    { type: "ratio", ratio: 1, now: 1200 },
    { type: "tick", now: 3000 },
  ]);
  assert.equal(r.fires, 1);
  const reset = nextViewability(r.state, { type: "reset" });
  assert.equal(reset.state.fired, false);
  const again = run([
    { type: "ratio", ratio: 1, now: 5000 },
    { type: "tick", now: 6000 },
  ], reset.state);
  assert.equal(again.fires, 1);
});

test("a bad ratio counts as not visible", () => {
  const r = run([
    { type: "ratio", ratio: Number.NaN, now: 0 },
    { type: "tick", now: 2000 },
  ]);
  assert.equal(r.fires, 0);
});
