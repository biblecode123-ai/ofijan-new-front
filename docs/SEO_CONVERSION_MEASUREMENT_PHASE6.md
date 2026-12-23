# Ofijan SEO Organic Conversion Measurement — Phase 6

Status: implementation contract and validation plan. This document does not claim that GA4 events have been verified in production.

## 1. Objective

Measure whether non-branded organic visitors from Exit Exam, blueprint and NGAT search journeys reach meaningful learning actions. Search rankings and page views are acquisition signals, not business outcomes.

The measurement path is:

1. Organic landing page visit.
2. Engagement with a preparation guide or blueprint resource.
3. Click-through to a relevant practice destination.
4. Exam attempt start.
5. Exam completion.

Keep the student value signal primary: a practice attempt is more meaningful than a page view or an arbitrary time-on-page threshold.

## 2. Existing implementation discovered

- `src/shared/components/AnalyticsPageViewTracker.tsx` sends GA4 `page_view` events on pathname/query-string changes.
- `src/shared/lib/analytics.ts` already exposes `trackEvent`, `trackExamStart`, `trackExamComplete`, `trackSignUp`, `trackLogin`, `trackSearch`, and `trackPremiumIntent`.
- `trackExamStart` and `trackExamComplete` are helper definitions; their presence alone does not prove that the corresponding user actions are wired or that GA4 receives them.
- Phase 5 adds `GuideResourceLink`, which sends `guide_resource_click` with `guide_slug`, `resource_path`, and `resource_type`.
- The guide resource-click change is on the Phase 5 PR branch and is not yet a verified production event.
- `src/shared/hooks/useTraffic.ts` contains a disabled backend tracking fetch. It should not be enabled as part of this phase without an agreed backend contract.

## 3. Event contract

| Event | Trigger | Required parameters | GA4 role |
|---|---|---|---|
| `page_view` | Existing route view tracker | `page_path` | Acquisition / landing page |
| `guide_resource_click` | Reader follows a guide's related resource link | `guide_slug`, `resource_path`, `resource_type` | Intermediate intent |
| `exam_start` | A real exam attempt begins, after access checks and successful initialization | `exam_id`, `exam_title`, `exam_mode` | Primary learning conversion |
| `exam_complete` | Attempt is successfully submitted/completed | `exam_id`, `score`, `total_questions`, `passed` when known | Learning outcome |
| `sign_up` | Successful account creation, not a button click | `method` | Secondary conversion |

Do not fire `exam_start` on an exam card click, mode-selection click, paywall view, failed API request, or blocked attempt. Do not fire `exam_complete` when a student merely opens a result screen.

## 4. Organic landing-page groups

Use stable page groups rather than inventing a separate event for every URL:

- `exit_exam_hub`: `/exams/exit-exam` and its department/year children.
- `blueprint`: `/blueprint` and blueprint guide pages.
- `ngat`: `/exams/gat` and NGAT guide pages.
- `other_seo_guides`: remaining `/guides/*` pages.

The landing-page group can be derived in GA4 from page path or a documented custom dimension. Avoid sending personally identifiable information, student names, email addresses, phone numbers, answer text, or free-text search terms containing personal data.

## 5. KPI definitions

Report these separately; do not combine them into one vanity score.

- **Organic landing sessions**: sessions whose session default channel group is Organic Search, grouped by landing page.
- **Guide-to-practice click rate**: sessions with at least one `guide_resource_click` divided by sessions landing on a guide page.
- **Practice-start rate**: sessions with at least one valid `exam_start` divided by organic landing sessions in the same landing-page group.
- **Completion rate**: sessions with `exam_complete` divided by sessions with a valid `exam_start`. Also report attempt-level completion if attempt identifiers are available and privacy-safe.
- **Signup rate**: sessions with a successful `sign_up` divided by organic landing sessions. Keep secondary to practice-start and completion.
- **Search performance**: Search Console clicks, impressions, CTR and average position, kept separate from GA4 sessions and events.

Use session-scoped attribution for the funnel. Do not assume Search Console clicks equal GA4 sessions; consent, browser behavior, time zones, redirects and measurement differences make them different datasets.

## 6. GA4 configuration and QA

After the relevant PRs are merged and deployed:

1. Open GA4 DebugView and visit an Exit Exam landing page from a test session.
2. Open a guide and follow a related practice link. Confirm one `guide_resource_click` with the correct slug, path and resource type.
3. Start an eligible practice exam. Confirm one `exam_start` only after the attempt actually begins.
4. Complete and submit the attempt. Confirm one `exam_complete`.
5. Repeat a blocked/premium-gated attempt and verify it does not produce a false `exam_start`.
6. Verify signup only after successful account creation.
7. Check event counts for accidental duplicate firing during route transitions, hydration, retries and React Strict Mode.
8. Confirm events contain no personally identifiable information.
9. Mark `exam_start` and `exam_complete` as key events only after QA confirms their semantics. Keep `guide_resource_click` as a diagnostic/intermediate event, not a business conversion.

## 7. Reporting cadence

- Weekly: Search Console query/page performance and GA4 organic landing sessions.
- Weekly: guide resource click-through and valid exam starts by landing-page group.
- Monthly: completion and signup rates, segmented by Exit Exam, blueprint and NGAT.
- Compare equivalent date ranges and annotate releases, campaign activity, major content changes and tracking changes.

Do not set numeric conversion targets until a clean baseline has been collected for at least one complete reporting cycle.

## 8. Release gates and known limitations

- Phase 5 PR #98 must be merged before its `GuideResourceLink` instrumentation exists on main.
- The `trackExamStart` and `trackExamComplete` helpers must be traced to actual attempt lifecycle callbacks before claiming those events are live. This phase audit has not yet established those call sites.
- GA4 DebugView access and a deployed test session are required to verify event receipt; repository code review cannot substitute for that verification.
- Build, lint and tests remain subject to successful GitHub Actions runs.
- Do not enable the commented backend traffic endpoint or add a second analytics pipeline as a workaround.

## 9. Completion criteria

Phase 6 is complete only when:
- Event definitions and KPI formulas are documented and agreed.
- Guide resource clicks are verified in DebugView.
- Exam start and completion events are wired to the true attempt lifecycle and verified.
- Duplicate and false-positive events are ruled out.
- GA4 reporting can segment the organic funnel into Exit Exam, blueprint and NGAT groups.
- Production verification evidence is recorded.