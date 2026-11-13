import { test } from "node:test";
import assert from "node:assert/strict";
import {
  shouldShowPasswordNudge,
  PASSWORD_NUDGE_REMIND_AFTER_DAYS,
} from "./passwordNudge.ts";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000; // arbitrary fixed "now"

test("shows for social sign-ups that never chose a password", () => {
  assert.equal(
    shouldShowPasswordNudge({ hasPassword: false, dismissedAt: null, now: NOW }),
    true
  );
});

test("hidden when a password exists", () => {
  assert.equal(
    shouldShowPasswordNudge({ hasPassword: true, dismissedAt: null, now: NOW }),
    false
  );
});

test("hidden when the flag is absent (older payloads) — never nag needlessly", () => {
  assert.equal(
    shouldShowPasswordNudge({ hasPassword: undefined, dismissedAt: null, now: NOW }),
    false
  );
});

test("hidden during the snooze after Later", () => {
  assert.equal(
    shouldShowPasswordNudge({
      hasPassword: false,
      dismissedAt: NOW - 1 * DAY,
      now: NOW,
    }),
    false
  );
  assert.equal(
    shouldShowPasswordNudge({
      hasPassword: false,
      dismissedAt: NOW - (PASSWORD_NUDGE_REMIND_AFTER_DAYS * DAY - 60_000),
      now: NOW,
    }),
    false
  );
});

test("re-shows once the snooze has elapsed", () => {
  assert.equal(
    shouldShowPasswordNudge({
      hasPassword: false,
      dismissedAt: NOW - PASSWORD_NUDGE_REMIND_AFTER_DAYS * DAY,
      now: NOW,
    }),
    true
  );
});

test("hidden forever once cleared (flag removed after set-password)", () => {
  // clearPasswordNudge() removes the key → dismissedAt null + hasPassword true
  // after refresh; but even a stale dismissed timestamp cannot override the
  // has_password flip.
  assert.equal(
    shouldShowPasswordNudge({ hasPassword: true, dismissedAt: NOW - 30 * DAY, now: NOW }),
    false
  );
});
