import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AD_VIEWER_STORAGE_KEY,
  aspectRatioOf,
  bannerPlacementFor,
  buildActiveAdsPath,
  buildTrackBody,
  buildTrackPath,
  canOptimizeImage,
  clickDestination,
  ctaLabel,
  getAdViewerId,
  isSlideshow,
  isValidViewerId,
  itemsFromResponse,
  parseAspectRatio,
  randomId,
  safeHttpsUrl,
  servedKey,
  slideIntervalMs,
  slidesOf,
} from "./adDelivery.ts";
import type { AdItem } from "../apiTypes.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

function item(overrides: Partial<AdItem> = {}): AdItem {
  return {
    id: "c12",
    source: "campaign",
    campaign_id: 3,
    creative_id: 12,
    legacy_ad_id: null,
    placement: "header",
    placement_key: "site_footer_banner",
    title: "Prep course",
    description: null,
    ad_type: "banner",
    media_type: "image",
    media_url: "https://2019api.ofijan.com/storage/a.png",
    thumbnail_url: null,
    alt_text: null,
    click_url: "https://example.com/x",
    cta_text: null,
    sponsor_name: "Acme",
    start_date: null,
    expiration_date: null,
    is_active: true,
    is_slideshow: false,
    slideshow_timer: 0,
    slideshow_enabled: false,
    slideshow_duration_seconds: 0,
    media: [],
    has_multiple_media: false,
    media_count: 0,
    tracking_token: "tok-1",
    display: { aspect_ratio: "8:1", width: 1200, height: 150 },
    ...overrides,
  };
}

test("viewer id is generated once, stored under ofj_ad_vid and reused", () => {
  const s = memoryStorage();
  const first = getAdViewerId(s, () => "11111111-2222-4333-8444-555555555555");
  assert.equal(first, "11111111-2222-4333-8444-555555555555");
  assert.equal(s.data.get(AD_VIEWER_STORAGE_KEY), first);
  assert.equal(getAdViewerId(s, () => "should-not-be-used-xyz"), first);
});

test("an invalid stored viewer id is replaced", () => {
  const s = memoryStorage({ [AD_VIEWER_STORAGE_KEY]: "bad id!" });
  assert.equal(getAdViewerId(s, () => "abcdefgh12345678"), "abcdefgh12345678");
  assert.equal(s.data.get(AD_VIEWER_STORAGE_KEY), "abcdefgh12345678");
});

test("viewer id works without storage or when storage throws", () => {
  assert.equal(getAdViewerId(null, () => "abcdefgh1234"), "abcdefgh1234");
  const throwing = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(getAdViewerId(throwing, () => "abcdefgh5678"), "abcdefgh5678");
});

test("viewer id format follows the contract", () => {
  assert.equal(isValidViewerId("abcdefgh"), true);
  assert.equal(isValidViewerId("a".repeat(64)), true);
  assert.equal(isValidViewerId("a".repeat(65)), false);
  assert.equal(isValidViewerId("short"), false);
  assert.equal(isValidViewerId("has space x"), false);
  assert.equal(isValidViewerId(null), false);
});

test("randomId makes valid v4 UUIDs with and without randomUUID", () => {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  assert.match(randomId(), uuid);
  const noRandomUUID = { getRandomValues: <T extends ArrayBufferView>(a: T) => { new Uint8Array(a.buffer).fill(7); return a; } };
  const id = randomId(noRandomUUID);
  assert.match(id, uuid);
  assert.match(randomId(null), uuid);
  assert.ok(isValidViewerId(randomId()));
});

test("active ads path carries channel and only the context it was given", () => {
  assert.equal(buildActiveAdsPath("homepage_top"), "/ads/active/homepage_top?channel=website");
  assert.equal(
    buildActiveAdsPath("exit_exam_banner", { category: "exit-exam", departmentId: "42", path: "/exams/exit-exam/accounting?x=1", limit: 3 }),
    "/ads/active/exit_exam_banner?channel=website&category=exit-exam&department_id=42&path=%2Fexams%2Fexit-exam%2Faccounting&limit=3",
  );
  assert.equal(buildActiveAdsPath("department_banner", { departmentId: "abc" }), "/ads/active/department_banner?channel=website");
  assert.equal(buildActiveAdsPath("site_popup", { limit: 50 }), "/ads/active/site_popup?channel=website&limit=10");
  assert.equal(buildActiveAdsPath("site_popup", { limit: 0 }), "/ads/active/site_popup?channel=website&limit=1");
  assert.equal(buildActiveAdsPath("gat_banner", { category: "", departmentId: null }), "/ads/active/gat_banner?channel=website");
});

test("tracking path and body follow the contract", () => {
  assert.equal(buildTrackPath({ id: "c12" }, "impression"), "/ads/c12/impression");
  assert.equal(buildTrackPath({ id: 45 }, "click"), "/ads/45/click");
  assert.deepEqual(buildTrackBody({ tracking_token: "tok" }, "site_popup", "k-1"), {
    tracking_token: "tok",
    placement: "site_popup",
    channel: "website",
    idempotency_key: "k-1",
  });
  assert.deepEqual(buildTrackBody({ tracking_token: null }, "blog_sidebar", "k-2"), {
    placement: "blog_sidebar",
    channel: "website",
    idempotency_key: "k-2",
  });
});

test("served key prefers the tracking token", () => {
  assert.equal(servedKey({ id: "c1", tracking_token: "abc" }), "t:abc");
  assert.equal(servedKey({ id: 9, tracking_token: null }), "id:9");
});

test("response items are read defensively", () => {
  assert.equal(itemsFromResponse(null).length, 0);
  assert.equal(itemsFromResponse({ data: { id: 1 } }).length, 0);
  assert.equal(itemsFromResponse({ data: [{ id: 1 }, null, "x", { title: "no id" }] }).length, 1);
});

test("old banner positions map to placement keys", () => {
  assert.equal(bannerPlacementFor("top"), "site_footer_banner");
  assert.equal(bannerPlacementFor("in-content"), "site_footer_banner");
  assert.equal(bannerPlacementFor("sidebar"), "blog_sidebar");
  assert.equal(bannerPlacementFor(undefined), "site_footer_banner");
});

test("aspect ratios parse from the display hint", () => {
  assert.equal(parseAspectRatio("8:1"), 8);
  assert.equal(parseAspectRatio("4:3"), 4 / 3);
  assert.equal(parseAspectRatio("6.4:1"), 6.4);
  assert.equal(parseAspectRatio("16/9"), 16 / 9);
  assert.equal(parseAspectRatio("1"), 1);
  assert.equal(parseAspectRatio("junk", 2), 2);
  assert.equal(parseAspectRatio(null, 3), 3);
  assert.equal(aspectRatioOf(item({ display: { aspect_ratio: "", width: 300, height: 250 } })), 1.2);
  assert.equal(aspectRatioOf(null, 1), 1);
});

test("slides come from media in order, else media_url; text ads have none", () => {
  const withMedia = item({
    is_slideshow: true,
    media: [
      { id: 2, url: "https://a/2.png", image_url: "", media_type: "image", caption: null, sort_order: 2 },
      { id: 1, url: "", image_url: "https://a/1.mp4", media_type: "video", caption: "c", sort_order: 1 },
    ],
  });
  assert.deepEqual(slidesOf(withMedia).map((s) => s.url), ["https://a/1.mp4", "https://a/2.png"]);
  assert.equal(slidesOf(withMedia)[0].mediaType, "video");
  assert.equal(isSlideshow(withMedia), true);
  assert.equal(slidesOf(item()).length, 1);
  assert.equal(isSlideshow(item()), false);
  assert.equal(slidesOf(item({ media_type: "text", media_url: null, ad_type: "text" })).length, 0);
});

test("slide interval uses seconds, tolerates legacy ms and clamps", () => {
  assert.equal(slideIntervalMs(item({ slideshow_duration_seconds: 7 })), 7000);
  assert.equal(slideIntervalMs(item({ slideshow_timer: 5000 })), 5000);
  assert.equal(slideIntervalMs(item({ slideshow_timer: 4 })), 4000);
  assert.equal(slideIntervalMs(item({ slideshow_duration_seconds: 0.5 })), 2000);
  assert.equal(slideIntervalMs(item()), 5000);
});

test("click destination: backend first, client URL only when the backend did not answer", () => {
  const it = item({ click_url: "https://client.example/x" });
  assert.equal(clickDestination("https://server.example/y", it, true), "https://server.example/y");
  assert.equal(clickDestination(null, it, true), null);
  assert.equal(clickDestination(null, it, false), "https://client.example/x");
  assert.equal(clickDestination("javascript:alert(1)", it, true), null);
  assert.equal(clickDestination(null, item({ click_url: null }), false), null);
  assert.equal(clickDestination(null, item({ click_url: "http://insecure.example" }), false), null);
});

test("safe https URLs and CTA labels", () => {
  assert.equal(safeHttpsUrl("https://x.com/a"), "https://x.com/a");
  assert.equal(safeHttpsUrl("http://x.com"), null);
  assert.equal(safeHttpsUrl("not a url"), null);
  assert.equal(ctaLabel({ cta_text: "  Apply now " }), "Apply now");
  assert.equal(ctaLabel({ cta_text: null }), "Learn more");
});

test("next/image is used only for hosts next.config allows", () => {
  assert.equal(canOptimizeImage("https://2019api.ofijan.com/storage/a.png"), true);
  assert.equal(canOptimizeImage("https://cdn.advertiser.com/a.png"), false);
  assert.equal(canOptimizeImage("http://2019api.ofijan.com/a.png"), false);
  assert.equal(canOptimizeImage(null), false);
});
