# OFIJAN — API, DATA-FETCHING & PERFORMANCE AUDIT (Phase 0)

Scope: `ofijan-backend` (Laravel API), `ofijan-cms` (admin), `ofijan-new-front` (student).
Method: static trace of routes → controllers → services → queries, plus live payload
measurements against production (`ofijan.barakaagroplc.com`, 2026-09-11). No code changed.

---

## A. EXECUTIVE SUMMARY

The backend's pagination architecture is **fundamentally sound** (80 controllers use
`paginate()`; the student exam flow eager-loads exactly what it maps and strips keys).
The real cost centers are:

1. **Three parallel data-fetching stacks on the frontend** that don't share caches.
2. **The `/api/exam-counts` workaround** — the backend's inconsistent `questions_count`
   forces the frontend to download **entire question banks to compute a COUNT()**.
3. **Request waterfalls** on exam mode pages (up to 4 sequential round trips, one of
   them the full question bank).
4. **CMS fetch-layer split-brain** — a tuned react-query provider exists but only 11
   files use it; 129 sites hand-roll fetches through a duplicated `api.ts`/`fetcher.ts`
   auth layer.
5. A handful of genuinely broken/wasteful backend endpoints (below).

Measured today (uncompressed):
| Endpoint | Size | Verdict |
|---|---:|---|
| `GET /api/v1/departments/list-all` | 69,512 B | unpaginated, no frontend consumer found |
| `GET /api/v1/allexams?per_page=50` | 46,664 B | paginated + cached; over-fetches relations |
| `GET /api/v1/exams/public` (12 cards) | 29,966 B | ~2.5 KB/card; cards need ~0.3 KB |
| `GET /api/v1/exam-categories/statistics` | 13,097 B | acceptable |
| `GET /api/v1/exam-categories` | 2,423 B | fine |
| `POST /api/exam-counts` (cold, 30 ids) | ~200–600 KB server-side in | full question banks downloaded to count |

---

## B. API INVENTORY (core student surface, traced)

```text
GET /api/v1/exams/public              PublicExamController@index
  → with(category,createdBy,department,course) + withCount(questions) + paginate(12)
  ✓ correct; over-fetches course/department objects for card rendering

GET /api/v1/allexams                  ExamController@getallexams (legacy namespace, routed)
  → Cache::remember 120s keyed page+per_page+user; with(category,creator,department);
    paginate(min(per_page,200)); EntitlementService audience filter
  ✓ correct; overlaps /exams/public in purpose (see duplicate table)

GET /api/v1/exams/public/{id}         PublicExamController@show
  → with(category) + withCount(questions) …
GET /api/v1/exams/{id}                (student path tried FIRST by ModeSelectionPage)
GET /api/v1/exams/public/{id}/questions
  → Question::with(options,topic,passage) joined to exam_questions pivot,
    explicit field mapping, revealAnswerKey=false
  ✓ the heaviest real endpoint is well-shaped

GET /api/v1/departments               DepartmentController@index → paginate(10) ✓
GET /api/v1/departments/list-all      DepartmentController@listAll → get() ✗ unpaginated
GET /api/v1/exam-categories           paginated; /statistics aggregates ✓
GET /api/v1/topics                    TopicController@index → Topic::all()->groupBy('difficulty_level') ✗ BROKEN
POST /api/v1/questions/{id}/submit-answer  (practice check; C-2 guard added this session)
```

Frontend entry points that fan out from these: `apiClient.ts` (2,095 lines, all students
surfaces), Next.js proxies `/api/departments`, `/api/exam-counts`, `/api/auth/*`,
plus 46 sites calling `fetch()` directly instead of the client.

---

## C. FINDINGS

### P1 — Backend root cause: `questions_count` null → frontend downloads question banks

`ExamResource`: `'questions_count' => $this->whenCounted('questions') ?? ($this->questions_count ?? 0)`
— `whenCounted()` returns **null unless the query ran `withCount('questions')`**, so any
listing/detail path that skips `withCount` (or any consumer reading the resource through a
path that doesn't) yields null. The frontend documented this defect itself
(`src/app/api/exam-counts/route.ts`: "the backend metadata endpoints report
`questions_count: null` … the authoritative per-exam source is the questions endpoint").

Consequence: `resolveExamCounts.ts` batches up to 30 exam ids → `/api/exam-counts` →
**fetches each exam's FULL questions endpoint** (~70–101 questions × options each) inside
the Next server, caches 6h, returns one integer per exam. A cold category page with 60
unresolved exams transfers roughly **6,000 questions server-side to display 60 integers**.

**Fix (backend, small):** make every exam response authoritative — `withCount` on all
exam listing/show paths feeding student surfaces, and/or change `ExamResource` to
`->questions_count` computed via `withCount` always. Then delete the `/api/exam-counts`
proxy + `resolveExamCounts` + `ModeSelectionPage`/`ExamModeSelection` count branches.
Effort: ~1 backend file + deleting 3 frontend compensations.

### P2 — Frontend: three uncoordinated fetch stacks

1. **SWR** installed, but used by only 4 files (`useOptimizedApi.ts`, blueprint hooks…);
   `useDashboardStats`'s 1-minute cache has **1 consumer**.
2. **`runtimeListStore` hooks** (`useDepartments`, `useExamCategories`) — well-designed:
   module-level cache, TTL + stale-while-revalidate, focus revalidation. Used by the main
   surfaces. ✓ keep, this is the house pattern.
3. **Raw `useEffect` + `useState` + apiClient** everywhere else (38 files), plus **46
   direct `fetch()` sites** bypassing the apiClient entirely (its auth/BOM/retry handling
   included).

Same metadata (categories, departments) is therefore fetched under different stacks on
different pages, and switching stacks per page means no shared cache hit between them.
**Fix:** converge on `runtimeListStore` for metadata and SWR for per-page resources;
ban new direct `fetch()` in components. No rewrite needed — extend the existing patterns.

### P3 — Waterfall: exam mode selection (highest-traffic student decision point)

`ModeSelectionPage.tsx`: `student.getExam` tries `GET /exams/{id}` first; on failure
falls back to `GET /exams/public/{id}` (both hit the network), then `GET /exam-modes`,
then, if the count is still 0 (P1), `GET /api/exam-counts` → **full question bank**.
Worst case: 4 sequential round trips, the last moving ~100–200 KB to show a number the
exam row already knows server-side. Also fires the same 4-step chain in
`ExamModeSelection.tsx` (per-exam count fetch at line 164).

**Fix:** P1 removes the last hop; make the exam fetch try public-first with student
enhancement (or a single backend `GET /exams/{id}/meta` that merges exam + modes +
count in one query) — modes and exam metadata come from the same DB rows.

### P4 — Client-side pagination of full arrays (12 sites)

`StudentDashboard`, `ExamsCategoriesPage` (×2), `StudentDashboardCategories/Departments`,
`ShortNotesPage`, `TutorMarketplacePage` (tutors + showcases), `UniversityListPage`,
`DepartmentSelector`, `BlueprintPage` all `fetch-all → filter → slice(pn)`.

| List | Current size | Verdict |
|---|---|---|
| categories / departments | ~10 / ~70 | tolerate now; watch |
| short notes, tutors, universities, showcases | unbounded growth | MUST move to server pagination (`?page=&q=`) before they grow |

### P5 — CMS: split-brain fetch layer

- `react-query-provider.tsx` exists and is **tuned** (5s staleTime, retry:1 with a
  documented reason — BI endpoints 403 by design were burning 7s/query ×13 queries).
- But only **11 files** use `useQuery`; **129 sites** call `fetch()`/`fetchApi` directly,
  re-implementing loading/error/refresh per page (`exams/page.tsx`, `courses/page.tsx`,
  `referrals/*` run up to 5 effect fetches each).
- `api.ts` and `fetcher.ts` **duplicate** base-URL resolution + token retrieval
  (`getToken` defined in both; fetcher imports only `handleAuthError`).

**Fix:** no rewrite — migrate the largest hand-rolled pages to react-query using the

### P6 — Broken / wasteful backend endpoints (verified)

| Endpoint | Problem | Action |
|---|---|---|
| `GET /topics` | `Topic::all()->groupBy('difficulty_level')` — topics table has NO `difficulty_level` column; every topic returns grouped under null | fix grouping or deprecate |
| `GET /intelligence/competitor-categories`, `/marketing-campaigns` | `::all()` unpaginated raw models | paginate or constrain |
| `GET /departments/list-all` | 69.5 KB unpaginated; no frontend consumer found (CMS uses `/colleges/list-all`) | DEPRECATE candidate; its `?search=&category_id=` server filtering already exists |
| `CourseController::getCourses` | `Course::all()` | paginate (legacy — verify consumers first) |
| `SystemSetting::all()` x4 sites | small table but re-queried every request | `Cache::remember` + bust on update (update path exists in same files) |
| `PointsSetting::all()->groupBy` | same class | same treatment |

### P7 — Over-fetching in card responses

`/exams/public` returns full `course` + `department` objects per exam card (~2.5 KB/card
measured); the card UI needs title, category, duration, audience, count. `ExamResource`
could gate heavy relations with `when(...)` or accept a `?fields=` hint. Low urgency
(paginated), but ~8x payload reduction is available on the home/category hot path.

### P8 — Acceptable as-is (documented so they are not "fixed" needlessly)

- Per-answer save endpoint: throttled, guarded, idempotent dedup — fine.
- Exam questions endpoint: single query + eager loads + explicit field mapping; keys stripped.
- Home bundle: 6 parallel `Promise.allSettled` requests — parallel is correct.
- Polling: `PaymentPage` (payment status), `TutorMessages` 15s delta poll (chat), `AdBanner`
  (local rotation) — all legitimate; no API polling abuse found.
- `AuthContext`: single `/api/auth/me` on mount + event-driven refresh — fine.

---

## D. DUPLICATE ENDPOINT / CLASS CLASSIFICATION

| A | B | Verdict |
|---|---|---|
| `GET /exams/public` (12/page, student) | `GET /allexams` (50/page, cached, audience filter) | **KEEP BOTH** — different audience/pagination; consolidate later under one resource |
| `GET /exams/{id}` student + fallback `GET /exams/public/{id}` | — | **CONSOLIDATE** — client tries both serially (P3); one authoritative detail endpoint |
| `DepartmentController@index` (paginated) | `DepartmentController@listAll` | **DEPRECATE** list-all (no consumer found) |
| CMS `api.ts fetchApi` | CMS `fetcher.ts` | **CONSOLIDATE** — fetcher becomes a thin wrapper over api.ts |
| Frontend `apiClient` | 46 direct `fetch()` sites | **CONSOLIDATE** — route through the client (BOM/auth handling lives there) |
| Legacy unrouted `App\Http\Controllers\{Question,Exam}Controller` | Api\V1 equivalents | **DEPRECATE** dead code (no runtime cost, high confusion cost) |

---

## E. REMEDIATION PLAN (ordered by impact/effort)

1. **P1** Backend: guarantee `questions_count` on all student exam paths; retire
   `/api/exam-counts` + `resolveExamCounts` + the two mode-page count branches.
   Highest single win: removes ~100-600 KB per cold page and one round trip.
2. **P3** Mode page: single meta fetch (exam + modes + count), public-first fallback.
3. **P6** Fix broken `/topics` grouping; paginate/deprecate the three `::all()` lists;
   cache system settings.
4. **P2** Frontend convergence: new pages use runtimeListStore/SWR; migrate the 10 worst
   direct-fetch files; leave the rest to natural churn.
5. **P4** Move tutors/notes/universities/showcases lists to server pagination as they grow
   (departments/categories can stay client-paginated for now).
6. **P5** CMS: migrate the top hand-rolled pages to the existing react-query setup;
   unify the token layer.
7. **P7** Gate heavy relations on `/exams/public` behind `?with=` or resource `when()`.

Explicitly NOT planned (audit-first rule): no new fetch architecture, no rewrite of
`apiClient.ts`, no cursor pagination (page navigation is genuinely needed), no caching
of attempt/live state.

---

## F. STOP

Phase 0 complete — no code changed in this audit (the C-2 security fix earlier today was
a separate authorized task). Remediation starts at plan item 1 on approval.
