import { test } from "node:test";
import assert from "node:assert/strict";
import { examAccess } from "./examAccess.ts";

test("only an open public exam is free", () => {
  assert.equal(examAccess({ isPremium: false, audience: "public" }), "free");
  assert.equal(examAccess({ isPremium: false, audience: "" }), "free");
  assert.equal(examAccess({ isPremium: true, audience: "public" }), "premium");
  assert.equal(examAccess({ isPremium: false, audience: "premium" }), "premium");
});

test("a password-protected exam is not called free", () => {
  assert.equal(examAccess({ isPremium: false, audience: "public", hasPassword: true }), "password");
  assert.equal(examAccess({ isPremium: true, audience: "public", hasPassword: true }), "premium");
});
