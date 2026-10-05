import { test } from "node:test";
import assert from "node:assert/strict";
import {
  shouldShowProfileSetupNudge,
  PROFILE_SETUP_REMIND_AFTER_DAYS,
} from "./profileNudge.ts";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000; // arbitrary fixed "now"

test("shows when armed and never dismissed", () => {
  assert.equal(
    shouldShowProfileSetupNudge({ pending: true, dismissedAt: null, now: NOW }),
    true
  );
});

test("hidden when not armed, even if dismissed long ago", () => {
  assert.equal(
    shouldShowProfileSetupNudge({ pending: false, dismissedAt: null, now: NOW }),
    false
  );
  assert.equal(
    shouldShowProfileSetupNudge({
      pending: false,
      dismissedAt: NOW - 10 * DAY,
      now: NOW,
    }),
    false
  );
});

test("hidden during the 3-day snooze after Later", () => {
  assert.equal(
    shouldShowProfileSetupNudge({
      pending: true,
      dismissedAt: NOW - 1 * DAY,
      now: NOW,
    }),
    false
  );
  assert.equal(
    shouldShowProfileSetupNudge({
      pending: true,
      dismissedAt: NOW - (PROFILE_SETUP_REMIND_AFTER_DAYS * DAY - 60_000),
      now: NOW,
    }),
    false
  );
});

test("re-shows once the 3-day snooze has elapsed", () => {
  assert.equal(
    shouldShowProfileSetupNudge({
      pending: true,
      dismissedAt: NOW - PROFILE_SETUP_REMIND_AFTER_DAYS * DAY,
      now: NOW,
    }),
    true
  );
  assert.equal(
    shouldShowProfileSetupNudge({
      pending: true,
      dismissedAt: NOW - 10 * DAY,
      now: NOW,
    }),
    true
  );
});
