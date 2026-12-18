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
