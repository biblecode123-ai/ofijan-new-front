import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isTitleSponsorExpired,
  parseTitleSponsor,
  titleSponsorEventBody,
  titleSponsorViewFor,
} from "./titleSponsor.ts";

const body = {
  success: true,
  data: {
    id: 7,
    label: "Official Title Sponsor",
    sponsor_name: "Acme Bank",
    description: "A bank for students.",
    partnership_statement: "Proud to support Ethiopian students.",
    website_url: "https://acme.example",
    cta: { text: "Open an account", url: "https://acme.example/students" },
    logo: { url: "https://api.example/storage/ads/logo.png", width: 400, height: 120 },
    logo_dark: null,
    logo_alt: "Acme Bank logo",
    start_date: "2027-01-01",
    end_date: "2027-12-31",
    ends_at: "2027-12-31T20:59:59+00:00",
    placements: {
      home: { enabled: true, variant: "homepage", message: null, show_cta: true },
      gat: { enabled: true, variant: "landing", message: "Good luck on the NGAT!", show_cta: false },
      blueprint_department: { enabled: true, variant: "compact", message: null, show_cta: true },
      exam_room: { enabled: true, variant: "compact", message: null, show_cta: true },
    },
    tracking_token: "tok.sig",
  },
};

const during = Date.parse("2027-06-01T10:00:00Z");

test("parses the payload and builds the view for each page", () => {
  const p = parseTitleSponsor(body);
  assert.ok(p);
  assert.equal(p.sponsor_name, "Acme Bank");
  // Unknown page keys are dropped.
  assert.deepEqual(Object.keys(p.placements).sort(), ["blueprint_department", "gat", "home"]);

  const home = titleSponsorViewFor(p, "home", during);
  assert.equal(home?.variant, "homepage");
  assert.equal(home?.message, "Proud to support Ethiopian students.");
  assert.deepEqual(home?.cta, { text: "Open an account", url: "https://acme.example/students" });
  assert.equal(home?.href, "https://acme.example/");

  const gat = titleSponsorViewFor(p, "gat", during);
  assert.equal(gat?.message, "Good luck on the NGAT!");
  assert.equal(gat?.cta, null);

  assert.equal(titleSponsorViewFor(p, "exams", during), null);
});

test("no sponsor, bad bodies and unsafe links", () => {
  assert.equal(parseTitleSponsor({ success: true, data: null }), null);
  assert.equal(parseTitleSponsor(null), null);
  assert.equal(parseTitleSponsor({ data: { id: "x", sponsor_name: "A" } }), null);
  assert.equal(parseTitleSponsor({ data: { id: 1, sponsor_name: "  " } }), null);

  const p = parseTitleSponsor({
    data: {
      ...body.data,
      website_url: "javascript:alert(1)",
      cta: { text: "Go", url: "http://insecure.example" },
      logo: { url: "javascript:alert(1)" },
    },
  });
  assert.ok(p);
  assert.equal(p.website_url, null);
  assert.equal(p.cta, null);
  assert.equal(p.logo, null);
  assert.equal(titleSponsorViewFor(p, "home", during)?.href, null);

  const http = parseTitleSponsor({ data: { ...body.data, logo: { url: "http://api.example/storage/l.png", width: 0 } } });
  assert.deepEqual(http?.logo, { url: "https://api.example/storage/l.png", width: null, height: null });
});

test("hidden after its last day and when a page is turned off", () => {
  const p = parseTitleSponsor(body);
  assert.equal(isTitleSponsorExpired(p?.ends_at, Date.parse("2027-12-31T20:00:00Z")), false);
  assert.equal(isTitleSponsorExpired(p?.ends_at, Date.parse("2027-12-31T21:00:00Z")), true);
  assert.equal(titleSponsorViewFor(p, "home", Date.parse("2028-01-02T00:00:00Z")), null);
  assert.equal(isTitleSponsorExpired(null), false);

  const off = parseTitleSponsor({
    data: { ...body.data, placements: { home: { enabled: false, variant: "homepage", message: null, show_cta: true } } },
  });
  assert.equal(titleSponsorViewFor(off, "home", during), null);
});

test("event body needs a token and names the page", () => {
  const view = titleSponsorViewFor(parseTitleSponsor(body), "gat", during)!;
  assert.deepEqual(titleSponsorEventBody(view, "key-12345678"), {
    tracking_token: "tok.sig",
    page_key: "gat",
    idempotency_key: "key-12345678",
  });
  assert.equal(titleSponsorEventBody({ ...view, trackingToken: null }), null);
});
