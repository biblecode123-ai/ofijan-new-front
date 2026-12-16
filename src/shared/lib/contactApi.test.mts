import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildContactPayload,
  validateContactForm,
  interpretContactResponse,
  submitContactMessage,
  CONTACT_HONEYPOT_FIELD,
} from "./contactApi.ts";

const VALID = {
  name: "  Abebe Kebede ",
  email: " abebe@example.com ",
  subject: "  Exit exam question ",
  message: "  Hello, I have a question about the practice tests.  ",
};

test("payload is trimmed, empty subject becomes null, honeypot defaults to empty", () => {
  assert.deepEqual(buildContactPayload(VALID), {
    name: "Abebe Kebede",
    email: "abebe@example.com",
    subject: "Exit exam question",
    message: "Hello, I have a question about the practice tests.",
    website: "",
  });
  assert.equal(buildContactPayload({ ...VALID, subject: "   " }).subject, null);
  assert.equal(CONTACT_HONEYPOT_FIELD, "website");
  assert.equal(buildContactPayload({ ...VALID, website: "spam" }).website, "spam");
});

test("valid input passes validation", () => {
  assert.deepEqual(validateContactForm(VALID), { valid: true, errors: {} });
  assert.equal(validateContactForm({ ...VALID, subject: "" }).valid, true);
});

test("validation mirrors the backend limits", () => {
  const empty = validateContactForm({ name: " ", email: "", subject: "", message: "" });
  assert.equal(empty.valid, false);
  assert.deepEqual(Object.keys(empty.errors).sort(), ["email", "message", "name"]);

  const tooLong = validateContactForm({
    name: "a".repeat(101),
    email: `${"e".repeat(185)}@x.com`,
    subject: "s".repeat(151),
    message: "m".repeat(5001),
  });
  assert.deepEqual(Object.keys(tooLong.errors).sort(), ["email", "message", "name", "subject"]);

  assert.ok(validateContactForm({ ...VALID, email: "not-an-email" }).errors.email);
  assert.ok(validateContactForm({ ...VALID, message: "too short" }).errors.message);
  assert.equal(validateContactForm({ ...VALID, message: "1234567890" }).valid, true);
});

test("only a 2xx counts as sent", () => {
  assert.deepEqual(interpretContactResponse(201, { success: true, message: "Received." }), {
    ok: true,
    message: "Received.",
  });
  assert.equal(interpretContactResponse(200, null).ok, true);

  const limited = interpretContactResponse(429, { message: "Too Many Attempts." });
  assert.equal(limited.ok, false);
  assert.equal(!limited.ok && limited.kind, "rate_limited");

  const server = interpretContactResponse(500, null);
  assert.equal(!server.ok && server.kind, "server");
  assert.equal(interpretContactResponse(502, { success: false }).ok, false);
});

test("422 field errors are passed through", () => {
  const result = interpretContactResponse(422, {
    success: false,
    message: "Validation failed",
    errors: { email: ["The email must be a valid email address."], message: "Too short" },
  });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.kind, "validation");
  assert.deepEqual(!result.ok && result.fieldErrors, {
    email: "The email must be a valid email address.",
    message: "Too short",
  });
});

test("submit posts JSON to /v1/contact with the token when present", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fakeFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ success: true, message: "Thanks" }), { status: 201 });
  }) as unknown as typeof fetch;

  const result = await submitContactMessage(VALID, { fetchImpl: fakeFetch, baseUrl: "/api/v1", token: "abc" });

  assert.deepEqual(result, { ok: true, message: "Thanks" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/api/v1/contact");
  assert.equal(calls[0].init.method, "POST");
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers.Authorization, "Bearer abc");
  assert.equal(headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(String(calls[0].init.body)), buildContactPayload(VALID));
});

test("submit sends no Authorization header for guests and reports network errors", async () => {
  let seen: Record<string, string> = {};
  const okFetch = (async (_url: string, init: RequestInit) => {
    seen = init.headers as Record<string, string>;
    return new Response("not json", { status: 201 });
  }) as unknown as typeof fetch;
  const ok = await submitContactMessage(VALID, { fetchImpl: okFetch, baseUrl: "/api/v1", token: null });
  assert.equal(ok.ok, true);
  assert.equal("Authorization" in seen, false);

  const failingFetch = (async () => {
    throw new TypeError("Failed to fetch");
  }) as unknown as typeof fetch;
  const failed = await submitContactMessage(VALID, { fetchImpl: failingFetch, baseUrl: "/api/v1", token: null });
  assert.equal(!failed.ok && failed.kind, "network");
});
