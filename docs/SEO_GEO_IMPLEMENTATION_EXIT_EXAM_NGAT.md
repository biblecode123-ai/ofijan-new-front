# Ofijan SEO/GEO implementation — Exit Exam and NGAT/GAT

## Scope

This change set hardens the frontend for Ofijan's two public search priorities:
- Ethiopian University Exit Exam
- National Graduate Admission Test (NGAT/GAT)

It does not promise a Google ranking, a fixed SEO score, or AI citations. Those depend on production behavior, Search Console data, competition, content quality, authoritative references, and external signals.

## Implemented in this branch

1. Added `src/shared/lib/seoExamVisibility.ts` as a shared, fail-closed rule for identifying Exit Exam and NGAT/GAT categories.
2. Added unit tests covering known focus categories, excluded categories, unknown categories, and department-based fallback.
3. Added a GitHub Actions validation workflow to run tests, lint and the production build on this feature branch and pull requests to main.
3. Tightened dynamic sitemap exam inclusion:
   - Includes explicitly identified Exit Exam and NGAT/GAT exams.
   - Allows a missing category only when the exam belongs to a department positively identified as one of the two focus categories.
   - Excludes unknown and non-focus categories.
   - Restricts past-paper department/set URLs to known Exit Exam departments.
4. Exposed category metadata from the public exam API response for page-level indexability decisions.
5. Changed individual exam metadata:
   - Backend errors now produce `noindex, follow` rather than generic indexable “Exam #ID” pages.
   - Only known Exit Exam and NGAT/GAT exams are indexable.
   - When the API omits a category, a known Exit Exam department is accepted as a safe fallback.
6. Tightened blueprint discovery and direct blueprint lookup:
   - Only departments explicitly identified as Exit Exam departments are eligible.
   - Missing category metadata is no longer treated as proof that a department belongs to Exit Exam.
7. Kept the legacy `/exams/department/[id]` route usable, but marked non-focus department pages `noindex`.
8. Marked the legacy `/real-exam` category route `noindex`.
9. Updated study-plan metadata to target Exit Exam and NGAT/GAT rather than a generic national-exam audience.

## Existing implementation retained

The main branch already contained:
- Site-wide metadata and page-specific metadata helpers.
- Canonical URL generation for indexable pages.
- Open Graph and Twitter metadata.
- Dynamic `robots.txt`.
- Dynamic XML sitemap generation.
- Explicit AI crawler rules including OAI-SearchBot and GPTBot.
- An `/llms.txt` route.
- Organization and WebSite JSON-LD.
- Breadcrumb, FAQ and ItemList structured data in relevant public pages.
- Exit Exam and NGAT/GAT landing pages.
- Department-specific Exit Exam landing pages.
- Exit Exam blueprint pages.
- Server-rendered category and department explanatory content.
- Google Search Console verification environment-variable support.
- Google Analytics integration.
- Private route indexing protections.

## Verification status

- Source changes committed to this feature branch.
- Added focused unit tests, but they have not yet been executed in this environment.
- TypeScript, lint, production build and full test suite have not yet been run.
- No live HTTP checks, Lighthouse run, Core Web Vitals field-data review, or Google Search Console inspection has been performed.
- No production deployment has been performed.

## Manual / external work still required

1. Run `npm ci`, `npm test`, `npm run lint`, and `npm run build` in CI or the project environment; resolve any failures.
2. Verify `https://ofijan.com/robots.txt`, `/sitemap.xml`, and `/llms.txt` after deployment.
3. Submit the sitemap in Google Search Console and inspect Page Indexing, Sitemaps, Core Web Vitals and Manual Actions.
4. Run PageSpeed Insights/Lighthouse on the homepage, Exit Exam hub, representative department page, NGAT hub and a public exam page.
5. Review actual official Exit Exam/NGAT source documents and record the issuing institution, title, URL, year/session and last-reviewed date on pages making official claims.
6. Confirm Ofijan's actual question-review process and reviewer identities before publishing reviewer credentials or editorial claims. No credentials or institutional endorsements should be invented.
7. Review blog posts and any user-generated/public content for relevance to Exit Exam and NGAT/GAT before allowing them to become search landing pages.
8. Check actual production crawler responses and AI referral traffic. A robots rule or `llms.txt` does not guarantee AI indexing or citations.

## Deployment

This branch is intentionally separate from `main`. Merge only after CI passes and the production owner approves the release.


## Phase 5 — Content acquisition and measurement

### Content system implemented

The frontend has a structured guide registry in `src/shared/lib/seoGuides.ts`. Each guide has:
- A unique canonical slug, title and description.
- A clear Exit Exam or NGAT/GAT category.
- Original sections and practical student guidance.
- Contextual links to relevant practice and supporting resources.
- Article structured data generated by the guide detail route.

The guide directory is a collection page. Individual guides are included in the XML sitemap explicitly. New guides must be added to both the registry and sitemap, then linked from the most relevant exam or blueprint landing page.

### Search-led priorities (GSC, 2026-09-20 to 2026-12-20)

The strongest observed non-branded opportunity in this sample is the blueprint directory:
- `blueprint for exit exam 2018 pdf`: 355 impressions, 35 clicks, average position 2.7.
- `blueprint exit exam`: 168 impressions, 21 clicks, average position 3.2.
- `blueprint for exit exam 2018 pdf free download`: 176 impressions, 19 clicks, average position 1.5.
- `blueprint for exit exam pdf`: 97 impressions, 3 clicks, average position 4.2.

NGAT query demand was much smaller in the same sample:
- `ngat exam`: 4 impressions, 1 click.
- `ngat questions`: 3 impressions, 1 click.
- `ngat exam questions and answers`: 3 impressions, 0 clicks.
- `ngat`: 2 impressions, 0 clicks.

These are Search Console observations, not monthly keyword-volume estimates. Small samples should not be treated as reliable demand forecasts. Maintain the NGAT cluster because it is a strategic product focus, but judge it by growth over longer windows and actual practice conversions.

Earlier department-page evidence for 2026-11-23 to 2026-12-20 included Pharmacy (212 impressions / 19 clicks), Information Technology (75 / 7), Amharic Language & Literature (66 / 8), Computer Science (63 / 4), Management / Business Administration (18 / 4), and Public Administration and Development Management (16 / 4). Use fresh page/query reports before choosing the next department pages to expand.

### Editorial workflow

1. **Discover:** Export Search Console query/page pairs for the previous 3 months and 12 months. Separate branded from non-branded demand where the property supports it. Record impressions, clicks, CTR, average position and landing page.
2. **Choose intent:** Identify whether the query needs a guide, a department page, a blueprint page or a practice destination. Do not create a new article if an existing destination already satisfies the intent.
3. **Verify:** Use current official university or Ministry material for administrative or exam-structure claims. Record source title, issuing institution, URL, publication/session date and review date. When sources conflict or are historical, say so and avoid presenting counts, dates, cutoffs or formats as current guarantees.
4. **Write for students:** Answer the query directly, provide useful steps/examples, explain limitations and link to a real Ofijan resource. No keyword stuffing, copied material, invented question banks, fake authors/reviewers, fabricated statistics or unsupported claims of official affiliation.
5. **Review:** Check factual accuracy, grammar, mobile readability, internal links, canonical metadata, one clear H1, structured data validity, sitemap inclusion and that every CTA works.
6. **Publish safely:** Open a focused PR, run tests/lint/build, review preview URLs and merge only after checks pass. Verify production status after deployment; do not infer deployment from a merged PR.
7. **Refresh:** Review after 28–56 days and again after 90 days. Improve pages with impressions but weak CTR; improve content and internal links for relevant queries around positions 5–20; consolidate overlapping pages when they compete for the same intent.

### Content-to-practice measurement

GA4 is already configured in the frontend through `googleAnalyticsId` and the shared `trackEvent` utility. Existing event helpers include:
- `sign_up` via `trackSignUp`.
- `exam_start` via `trackExamStart`.
- `exam_complete` via `trackExamComplete`.
- `view_promotion` via `trackPremiumIntent`.

Phase 5 adds `guide_resource_click` on resource links inside guide articles, with `guide_slug`, `resource_path` and `resource_type`. Use this to measure guide-to-practice navigation. It is an outbound click from the guide, not proof that an exam was started.

In GA4:
- Mark `sign_up` as a key event.
- Use `exam_start` as the practice activation event.
- Use `exam_complete` to measure completed practice.
- Keep `guide_resource_click` as a diagnostic content-navigation event; do not mark every click as a conversion.
- Review funnels by landing page / guide slug: organic session → guide resource click → sign-up → exam start → exam complete.
- Do not report registration or exam completion as SEO conversions until the corresponding GA4 events are verified in DebugView and Realtime. Confirm event names and parameters match the implementation.

### Remaining verification gates

- CI must successfully run `npm ci`, `npm test`, `npm run lint` and `npm run build`.
- Verify every new guide returns HTTP 200, self-canonical metadata, Article JSON-LD and sitemap inclusion after production release.
- Verify `guide_resource_click`, `sign_up`, `exam_start` and `exam_complete` in GA4 DebugView / Realtime.
- Confirm the NGAT official portal link and all official-source references remain current before publishing administrative updates.
- Revisit department content priorities with fresh Search Console data; do not automatically generate pages for every department.
