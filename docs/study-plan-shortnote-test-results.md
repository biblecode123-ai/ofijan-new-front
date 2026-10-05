# Study Plan + Short-Note Recommendations — Live Test Results (2026-09-18)

Tested end-to-end against the **local stack** (frontend :54415 → local Laravel backend :8000 → XAMPP MySQL, DB `ofijan`) with premium test account `quizflow_test@ofijan.local` (premium ✓).

> ⚠️ **Environment event:** mid-test, another agent (biblecode123-ai) force-reset the local DB and gutted the seeders. The schema was rebuilt via `php artisan migrate` (0 pending afterwards) and a minimal dataset was re-seeded manually: roles, college/department, blueprint + 2 courses/chapters/topics, premium user, 2 published short notes (topic-linked), 1 quiz exam (2 topic-linked questions), 1 completed attempt (2 wrong answers). A missing `user_daily_analytics` table (never had a migration in the repo) was created manually — later formalized by the other agent's commit `7a5ec18`.

---

## 1. Short-note suggestions after exam attempt ✅ (after 2 bug fixes)

**Backend** (`ExamAttemptShortNoteRecommendationService`):
- 🐛 **Bug 1 (500):** called `ShortNoteProtectionService::canAccess()` — a method that **doesn't exist**. Every `GET /exam-attempts/{id}` on a completed attempt 500'd, killing recommendations app-wide. Fixed to use the real `authorize(?User, $material): ?array` contract (`null` = granted, `[status, message]` otherwise).
- 🐛 **Bug 2 (wrong field names):** mapped `$note->course->course_name` / `$note->chapter->chapter_name` — those attributes don't exist (`name` on both models), so labels were always empty. Fixed.
- Matching verified: subtopic → topic → chapter → course priority; entitlement gating works (public notes pass for free users; premium-only notes correctly blocked).

**Frontend:**
- 🐛 **Bug 3 (wrong route):** `attemptAPI.getAttempt` called `GET /student/exams/attempts/{id}` — **no such backend route**. Laravel served the SPA HTML fallback; the page read `recommended_short_notes` off HTML → `[]`, silently. Fixed to the registered `GET /exam-attempts/{id}` (which returns `{ data, recommended_short_notes }`).
- 🐛 **Bug 4 (null-safety):** result page rendered `note.topic.name` unconditionally — chapter/course-matched notes have no topic → crash. Fixed to render topic • chapter • course whichever exist.
- 🐛 **Bug 5 (dead Retry):** the error state's Retry did `router.push()` to the **same route** — no remount, effect never re-ran, page stuck on "Couldn't load your result" even after auth recovered. Fixed to `window.location.reload()`.

**Verified live:** attempt with 2 wrong answers → result page shows "📚 Recommended Short Notes" with both notes, correct hierarchy labels ("Normalization Forms • Normalization • Database Systems", "Binary Trees • Trees • Data Structures") and missed-question counts. Screenshot captured.

## 2. Study plan creation ✅

- `POST /api/v1/study-plans` (`purpose: exit_exam`) → plan created `active`, availabilities stored, blueprint generator produced **2 course targets + 3 tasks** scheduled on exactly the enabled days (Sat 09:00–12:00, Mon/Wed 18:00–20:00).
- First attempt produced 0 targets/0 tasks — not a bug: the seed was missing the **`course_department` pivot** rows the generator requires (`Course::whereHas('departments')`). Seeded → works. (Note for real data: courses must be attached to the department's blueprint flow via this pivot.)
- Task complete (`/study-plan-tasks/1/complete`) and skip (`/2/skip`) both verified — statuses persisted, progress recomputed.

## 3. Detailed study plan view ✅ (after 1 bug fix)

- `/student/study-plan` dashboard renders real aggregates (2 active plans, upcoming task count).
- Row expand shows Plan Details / Timeline / Progress / Task Breakdown / Weekly Schedule.
- 🐛 **Bug 6 (stale progress):** `getCurrentStudyPlan` only merged `upcoming_tasks` (pending-only), so completed/skipped tasks were invisible — progress showed 0/1 and detail said "No tasks generated yet" with 3 tasks actually present. Fixed to always fetch the plan's full task list, merge real counts, and attach `plan.tasks` for the detail row.
- 🐛 **Bug 7 (empty breakdown):** the Task Breakdown section only rendered `theory/practice/revision` buckets, which the backend never sets → blank with tasks present. Added a total line: "3 tasks scheduled (1 done, 1 skipped, 1 pending)". Verified in UI.

## 4. "What must be improved" (mastery/analytics) ✅

- `study-mastery/calculate|profile|by-course|by-topic` all 200. With only quiz-engine data counted, local values are 0 (expected on the fresh DB) — returns valid JSON, UI-safe.
- 🐛 **Bug 8 (client paths):** `studyPlanAPI.getAnalyticsOverview/getWeeklyActivity/getImprovementTrend` called `/study-analytics/overview|weekly-activity|improvement-trend` — none exist (backend: `/study-analytics`, `/study-analytics/weekly`, `/study-analytics/trend`). All would 404→HTML. Fixed the three paths (no page consumes them yet, so no UI change; future consumers are safe).
- `/performance/study-analytics?period=` (the Study tab's data source) confirmed registered and returning.

---

## Verification
- `npx tsc --noEmit` — clean. `php -l` — clean.
- UI screenshots: result page (recommendations section) and study-plan detail row (progress + breakdown + weekly schedule).
- **Not fixed / noted:** (a) the local DB is a shared dev resource that other agents reset — the seed above is minimal and not a substitute for a proper seeder (DatabaseSeeder.php is currently deleted from the repo); (b) quiz-engine gamification (XP/streak) is unaffected here but returns zeros on the fresh DB; (c) the other agent's refactor deleted `study_materials` seeders — production data unaffected.

## Files changed
**Frontend** (uncommitted): `src/shared/lib/apiClient.ts` (attempt.getAttempt route, 3 analytics paths), `src/app/attempts/[attemptId]/result/page.tsx` (topic null-safety, real Retry), `src/features/study-plan/studyPlanApi.ts` (full-task merge), `src/features/study-plan/components/StudyPlanOverviewTable.tsx` (task total line).
**Backend** (committed by the other agent as part of their commits): `app/Services/Exam/ExamAttemptShortNoteRecommendationService.php` (authorize() + name fixes); `app/Services/HomepageService.php` (earlier most-attempted work).
