# OFIJAN EXAM ANALYTICS — Phase 0 Audit + Phase 1 Contract (DRAFT)

Ownership rules acknowledged: backend owns truth/aggregation/security/migrations;
CMS owns admin analytics UI; frontend only for student-own analytics (audit-only this
phase). No code changed — audit + contract draft only, per the Phase 0/1 STOP rules.

---

## PART 1 — WHAT ALREADY EXISTS (evidence-based)

### Backend (the good news: the spec's core principle is already real)

**1. `AdminBiDashboardService` (1,043 lines) — the authoritative analytics engine.**
Pure SQL aggregation, no PHP-side math on collections:
- `COUNT(DISTINCT exam_attempts.user_id) as unique_students` (line 289) — exactly the
  spec's unique-student definition, computed in the database.
- `topCategories`: JOIN exam_categories→exams→exam_attempts, GROUP BY category,
  COUNT(DISTINCT exams.id / attempts.id / attempts.user_id) — total_exams, total_attempts,
  unique_students per category.
- `topExams` (line 250): GROUP BY exam_id with COUNT(*) total_attempts.
- `topDepartments` (line 322): derived-student join, GROUP BY department.
- Revenue: `ApprovedPayment` grouped by plan with SUM(amount).
- Small in-service cache helper (Cache::get/put with TTL, lines 41–54).
Controller `AdminBiDashboardController` is a thin JSON shell. Routes are
`auth:sanctum + role:admin` — authorization enforced server-side. ✓

Endpoints: `/admin/bi/dashboard/{summary,top-exams,top-categories,top-departments,
users/distribution,users/universities,users/directory,users/growth,revenue}`.

**2. Analytics-ready indexes already exist** on `exam_attempts`:
`idx_dashboard_status_created (status,created_at)`, `idx_dashboard_user_exam_created
(user_id,exam_id,created_at)`, `idx_attempts_mode_status`, `idx_attempts_exam_score`,
plus student/exam composites. Most Phase 12 (optimization) work is already done. ✓

**3. Two older analytics stacks also exist** (duplication, see Part 3):
- `DashboardService` (count()-based, try/catch fallbacks) → `/admin/dashboard`,
  `/admin/stats`, `/admin/detailed-analytics`, `/reports/performance`.
- `Api\V1\Dashboard\AnalyticsController` + analytics service → `/admin/analytics/*`
  (users/exams/topics/questions/dashboard/revenue).
All three stacks are consumed by the CMS today (see below).

### CMS (admin analytics UI — already largely built)

- `use-bi-dashboard.ts`: **typed contract** (`BiSummary`, `TopExam`, `TopCategory` with
  `unique_students`, `DepartmentStat`) over react-query, 5-min staleTime, 10-min cache —
  the model implementation of "CMS consumes, never computes".
- BUT it also consumes the two older stacks: `analytics-api.ts`
  (`getDetailedAnalytics` + retry/fallback), `api.ts` `getAnalyticsDashboard()`,
  `getDetailedAnalytics()` (cached in `admin-data-context.tsx`).
- Three overlapping dashboard data sources in one admin app = three chances for
  numbers to disagree.

### Student frontend (audit-only finding)

Student-own analytics exist and stay student-scoped: `useStudentData` →
`student.getDashboard()` (total_exams_taken, average_score, time_spent, current_rank),
`getActivitySummary()`, attempts history + result/review pages. No global/admin
analytics are exposed to students (leaderboard is rank-scoped). ✓ Compliant with
spec §3; frontend untouched in this project unless Phase 10 requires student history.

---

## PART 2 — GAPS AGAINST THE SPEC

| # | Gap | Spec phase | Evidence |
|---|---|---|---|
| G1 | **Date filtering missing on core participation endpoints** — summary/top-exams/top-categories/top-departments have no date_from/date_to params (only directory + revenue paths filter by date, lines 923–926) | 6, 8, 9 | BI service grep: `whereDate` only at 923–926 |
| G2 | **No retake analytics** — no attempts-per-user distribution (1/2/3/4+) anywhere | 8 | grep retake/attempts-per/HAVING: only an unrelated `having(total_users)` |
| G3 | **No mode analytics** — `mode` enum (study/test/gaming/real_exam) and `idx_attempts_mode_status` exist, but no endpoint aggregates participation/performance by mode | 7 | — |
| G4 | **Pass/fail & pass rate not computed** — attempts store `score` but no `passed` snapshot (C-7 from security audit); no passes/fails/pass_rate metric in any stack | 9 | BI service has avg-score only via score index; no pass logic |
| G5 | **Three parallel stacks** — `/admin/bi/dashboard/*`, `/admin/analytics/*`, `/admin/detailed-analytics` overlap in purpose; CMS consumes all three | consolidation | Part 1 |
| G6 | `DashboardService` does per-role `User::whereHas('role')` count queries in try/catch chains (N queries for one dashboard) — superseded by BI service anyway | 12 | DashboardService lines 33–52 |

---

## PART 3 — CONSOLIDATION DECISION (Phase 1 recommendation)

**One authoritative analytics implementation = extend `AdminBiDashboardService`.**
- The old `/admin/analytics/*` and `/admin/detailed-analytics` endpoints become
  DEPRECATED once the BI endpoints cover their consumers (CMS `analytics-api.ts` +
  `admin-data-context.tsx` migrate to BI summary/categories).
- The spec's cross-repository rule is satisfied: backend computes, CMS displays,
  students see only their own data.
- No new tables, no new migrations needed for Phases 2–9 — existing
  `exam_attempts` + indexes + BI service are the foundation (spec §4 satisfied:
  no analytics table created just for aggregation).

---

## PART 4 — PHASE 1 ANALYTICS CONTRACT (backend-owned definitions, DRAFT)

All metrics filter on `exam_attempts` (soft-delete aware), joined to
`exams`/`exam_categories`/`departments` as needed. "Window" = optional
`date_from`/`date_to` on `attempt created_at` (G1 adds these params everywhere).

| Metric | Definition (exact SQL semantics) |
|---|---|
| Unique Students | `COUNT(DISTINCT exam_attempts.user_id)` (student-role users) in window |
| Total Attempts | `COUNT(*)` exam_attempts in window |
| Completed Attempts | `COUNT(*) WHERE status='completed'` in window |
| Active Attempts | `status IN ('started','in_progress') AND (end_time IS NULL OR end_time > NOW())` — point-in-time, window ignored |
| Passes / Fails | completed attempts where `score >= pass_mark` / `< pass_mark`, where pass_mark = the **snapshot taken at submission** (requires the C-7 fix; until then `exams.passing_percentage` join with a documented caveat) |
| Pass Rate | Passes ÷ Completed Attempts × 100 (completed only — never over all attempts) |
| Average Score | `AVG(score)` over completed attempts in window |
| Retakes | per (user, exam): attempt count bucketed 1 / 2 / 3 / 4+ in window (G2) |
| First-time participants | distinct users whose `MIN(attempt.created_at)` falls inside the window |
| Returning participants | distinct users with ≥1 attempt before window start and ≥1 inside |
| Mode participation | same metrics grouped by `exam_attempts.mode` — mode values come from the enum/catalog, never hardcoded lists in UI (G3) |

Aggregation levels: category → department → exam → student, per spec drill-down;
each level reports Total/Completed/Unique/Pass rate/Avg score.

---

## PART 5 — PHASE PLAN (respecting the ownership matrix)

- **Phase 2 (backend only)**: extend `AdminBiDashboardService` + routes with
  window params (G1), retake distribution (G2), mode aggregation (G3),
  passes/fails/pass-rate using the C-7 pass-mark snapshot (G4). Feature tests.
  CMS + frontend: NO changes.
- **Phase 3**: validate contracts against `use-bi-dashboard.ts` types (review only).
- **Phase 4 (CMS only)**: consolidate the admin dashboard on the BI stack; retire
  `analytics-api.ts` consumers; terminology per §7 (Unique Students / Total Attempts).
- **Phase 5–9**: drill-down + time/mode/retake/performance UI, all backend-computed.
- **Phase 10**: student history — backend reuses the same service; frontend only if
  the product asks for it.
- STOP after each phase with the §26 completion report.

## STOP

Phase 0 + Phase 1 (draft contract) complete. No implementation until the contract
terminology and the C-7 pass-mark snapshot decision are approved.
