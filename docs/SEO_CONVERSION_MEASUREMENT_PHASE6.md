# Ofijan SEO Organic Conversion Measurement — Phase 6

## Objective

Measure whether organic visitors arriving from Exit Exam, blueprint and NGAT searches reach meaningful learning actions. Search rankings and page views are acquisition signals, not business outcomes.

## Existing implementation and Phase 6 wiring

- `src/shared/components/AnalyticsPageViewTracker.tsx` sends GA4 `page_view` events on route changes.
- `src/shared/lib/analytics.ts` provides the shared `trackEvent`, `trackExamStart`, `trackExamComplete` and signup helpers.
- Phase 5 adds `GuideResourceLink` and `guide_resource_click` for clicks from guides to related resources.
- Phase 6 now wires `trackExamStart` and `trackExamComplete` in `src/apps/exams/pages/PublicTestMode.tsx`:
  - Start fires once the actual Study/Test interface is runnable, not on a card click, mode-selection click, loading screen or access gate.
  - Completion fires when the flow reaches results. A failed server submission returns before results and does not create a false completion.
  - Refs prevent duplicate events during rerenders and reset on retry.
  - The separate Real Exam mode is not yet covered by this wiring.
- Code review is complete; successful build/lint/test and GA4 DebugView verification are still pending.

## Event contract

| Event | Trigger | Required parameters | Role |
|---|---|---|---|
| `page_view` | Existing route tracker | `page_path` | Landing page |
| `guide_resource_click` | Guide reader follows related resource | `guide_slug`, `resource_path`, `resource_type` | Intermediate intent |
| `exam_start` | Runnable Study/Test interface enters testing state | `exam_id`, `exam_title`, `exam_mode` | Primary learning conversion |
| `exam_complete` | Practice flow reaches results after completion | `exam_id`, `total_questions` when known | Learning outcome |
| `sign_up` | Successful account creation | `method` | Secondary conversion |

Do not count an exam-card click, mode-selection click, paywall view, failed initialization or blocked attempt as an exam start. Do not count a failed submission as a completion.

## Organic landing-page groups

- `exit_exam_hub`: `/exams/exit-exam` and its department/year children.
- `blueprint`: `/blueprint` and blueprint guide pages.
- `ngat`: `/exams/gat` and NGAT guide pages.
- `other_seo_guides`: remaining `/guides/*` pages.

Derive groups from page path or a documented GA4 custom dimension. Never send student names, email addresses, phone numbers, answer text or other personally identifying information.

## KPI definitions

- **Organic landing sessions:** sessions with Organic Search as session default channel group, grouped by landing page.
- **Guide-to-practice click rate:** sessions with `guide_resource_click` divided by sessions landing on a guide.
- **Practice-start rate:** sessions with at least one valid `exam_start` divided by organic landing sessions in the same group.
- **Completion rate:** sessions with `exam_complete` divided by sessions with a valid `exam_start`. Also report attempt-level completion if privacy-safe attempt identifiers are available.
- **Signup rate:** sessions with successful `sign_up` divided by organic landing sessions.
- **Search performance:** Search Console clicks, impressions, CTR and average position, reported separately from GA4 sessions/events.

Use session-scoped attribution for the funnel. Search Console clicks are not the same as GA4 sessions.

## GA4 QA and release gates

After merge and deployment:

1. Use GA4 DebugView to visit an Exit Exam landing page.
2. Open a guide and follow a related practice link; verify one `guide_resource_click` with correct parameters.
3. Start an eligible Study/Test session; verify one `exam_start` after the interface is runnable.
4. Complete and submit; verify one `exam_complete`.
5. Test a blocked/premium-gated attempt; verify it does not create a false start.
6. Test retry and route transitions for duplicate events.
7. Confirm no personally identifiable information is sent.
8. Mark `exam_start` and `exam_complete` as GA4 key events only after validation. Keep guide clicks diagnostic, not a primary conversion.

Reporting: review Search Console and organic landing sessions weekly; review guide clicks, valid starts and completion monthly. Do not set conversion targets until a clean baseline has been collected for at least one complete reporting cycle.

## Outstanding work

- Instrument and verify the separate Real Exam flow only if it is part of the intended organic conversion funnel.
- Run successful CI build, lint and tests.
- Verify events in GA4 DebugView after deployment.
- Confirm guide click instrumentation from Phase 5 is present in production.
- Do not enable the disabled backend traffic endpoint or create a second analytics pipeline as a workaround.
