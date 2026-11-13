# OFIJAN — Test Mode Security & Comprehensive Report
## Phase 1 Audit Report (all three repositories)

> Scope: everything relevant to Test Mode, attempts, scoring, pass/fail, timers,
> question delivery, integrity events, and post-test reports.
> **No implementation has been done yet — this is the Phase 1 deliverable.**

---

## A. Existing architecture

### Backend (`ofijan-backend`, Laravel)

**Models & tables**
| Model | Table | Notes |
|---|---|---|
| `Exam` | `exams` | `exam_title`, `category_id` (FK exam_categories), `department_id`, `total_time` (int; **unit ambiguity — see C-1**), `passing_percentage` (int %, default 50), `is_active`, `password`, `audience`, soft deletes |
| `Question` | `questions` | `topic_id` (required FK), `sub_topic_id`, `course_id`, `chapter_id`, `difficulty`, `domain`, `bloom_level`, `points`, `passage_id`, `explanation`, `answer`; **legacy `exam_id` column still exists** — two sources of truth for exam↔question |
| `QuestionOption` | `question_options` | `question_id`, `option_label` (a–d), `option_text`, `is_correct` |
| `ExamQuestion` | `exam_questions` | pivot: `exam_id`, `question_id`, `order_number`, `points` — **the authoritative ordering/points source** |
| `ExamAttempt` | `exam_attempts` | `user_id`, `exam_id`, `exam_mode_id` (FK exam_modes), `status` enum(started/in_progress/completed/expired/abandoned), `attempt_status`, `start_time`, `end_time`, `completed_at`, `score` (decimal, **percentage**), `total_questions`, `correct_answers`, `wrong_answers`, `skipped_answers`, `time_taken`, `time_expired` (bool), `extra_time_used`, `session_id` (guest IP) |
| `StudentAnswer` | `student_answers` | `attempt_id`, `question_id`, `selected_option`, `selected_option_id`, `answer_text`, `is_correct`, `points`, `time_taken_seconds`, `confidence_level`, `initial_selected_option_id`, `answer_change_count`, `first_answered_at`, `question_snapshot` (JSON of question+options at answer time) |
| `ExamMode` | `exam_modes` | name catalog (study/test/gaming/real-exam); attempts store FK `exam_mode_id` |
| `ExamCategory` | `exam_categories` | `name`, `slug`, `time_limit_minutes`, countdown fields |
| Curriculum | `courses`, `chapters`, `topics`, `sub_topics` | full hierarchy **already exists**; `themes` does **not** exist anywhere |
| `UserActivityLog` | `user_activity_logs` | generic user-level activity log already used by attempt start/answer events |

**Key services / controllers**
- `ExamSubmissionService::processSubmission()` — transactional server-side scoring: validates question ∈ exam via pivot, `StudentAnswer::evaluate()` (server correctness), points from pivot, % score, correct/wrong/skipped counts, dispatches `ExamSubmitted`.
- `PublicExamController` — `index`, `show`, `getQuestions`, `getCategories`, `getByCategory`, `startAttempt`, `submitAttempt` (guest+auth; mode entitlement; daily limits).
- `ExamAttemptController` (student, `auth:sanctum`+`role:student`): `startExam`, `submitExam`, `getMyAttempts`, `getAttemptResult` (rich report), `flagQuestion`/`getFlags`; admin-only: `index`, `extendTime`, `manualGrade`, `autoSubmitExpired`, analytics.
- `StudentAnswerController::submitAnswer` — per-answer save with ownership check, completed/expired guards, question∈exam validation; correctness feedback **only in study mode**.
- `ExamAttemptService::autoSubmitExpiredAttempts()` + scheduled `quiz:expire-attempts` (quiz categories only).
- `EntitlementService` (audience gating).

**Routes (v1, relevant)**
```
GET  /exams/public/{id}/questions          public; answer-key protection
POST /exams/public/{id}/start              auth optional (guest session)
POST /exams/public/attempt/{id}/submit     auth optional
POST /student/exams/{examId}/start         auth+role:student
POST /student/exams/attempts/{id}/answer   auth+role:student, throttle 30/min
POST /student/exams/attempts/{id}/submit   auth+role:student
GET  /student/exams/attempts/{id}/result   auth+role:student (403 for other students)
POST /student/exams/attempts/{id}/flag     auth+role:student
GET  /exam-attempts/{id}                   roles admin/student/teacher (403 for other students)
POST /exam-attempts/{id}/extend-time       role:admin
POST /exam-attempts/auto-submit-expired    role:admin
```

**Encryption**: `App\Casts\ConditionalEncryption` on `questions.question_text/answer/explanation` — encrypted at rest, decrypted for authorized rendering. Not to be touched.

### CMS (`ofijan-cms`, Next.js admin)
- `src/app/(cms)/admin/exams/*` — exam CRUD incl. bulk edit of `passing_percentage`, `total_time`; `secure-exams` (real-exam management).
- `src/app/(cms)/admin/exam-attempts/page.tsx` — attempt list (ID, Exam, Student, Status, Score, Started, Submitted; status filter). **List only — no detail drill-down, no integrity view.**
- `src/lib/api.ts` → `examAttemptApi` (`getAll`, `getById`, `getResult`, `getOngoing`, `abandon`, `getExamStatistics`, `getStudentPerformance`, …) — **`getResult` client exists but is unused by any page**.
- No integrity-event UI (nothing exists backend-side to show yet).

### Frontend (`ofijan-new-front`, Next.js student app)
- Mode selection: `ModeSelectionPage.tsx` → `/student/exam/{id}/test|study|gaming|real-mode`.
- **Routed student Test Mode**: `src/app/student/exam/[id]/test/page.tsx` (472 lines) — the real student surface.
- **Public/guest Test Mode**: `PublicTestMode.tsx` (1,121 lines) — used by `/exam/[id]` and also wrapped by `/student/exam/[id]` (server page) — **two different test-mode implementations coexist**; guest one has a details→testing→results state machine, client-side scoring display, premium upsell modal.
- `StudyMode.tsx` — practice surface with AI explanations (must not regress).
- Attempt result pages: `/attempts/[attemptId]` (+`/result`, `/review`) — consume the **quiz-engine** result shape (`quizEngineApi.getResult`), not the general exam-attempt report.
- Real Mode (`real-mode/page.tsx`) is the only page already handling fullscreen/blur events.
- `apiClient.ts`: `student.startExamAttempt` (tries `/student/exams/{id}/start`, falls back to `/exams/public/{id}/start`), `finishExamAttempt` (`/student/exams/attempts/{id}/submit`), `submitAnswers` (`/student/answers/submit`), `exam.getQuestions` (`/exams/public/{id}/questions?mode=`).

---

## B. Existing functionality

### Already works (reuse, don't rebuild)
1. **Server-side scoring & submission** — `ExamSubmissionService` validates question∈exam, evaluates via `StudentAnswer::evaluate()`, computes % score and counts. Client-sent score/correct flags are never trusted.
2. **Answer-key protection on question delivery** — `PublicExamController::getQuestions` hard-codes `revealAnswerKey = false`: `is_correct`, `explanation`, `answer` are never sent (the old `?mode=study` leak is already closed).
3. **Attempt ownership & IDOR on core paths** — `startExam`/`submitExam`/`submitAnswer`/`getAttemptResult`/`show` all check `$attempt->user_id === auth()->id()` (403 otherwise); `exam-attempts.index` is admin-only.
4. **Ongoing-attempt protection (backend)** — `startExam` returns 422 with the existing attempt if one is `started|in_progress` (covers refresh-reuse if the frontend handles the 422).
5. **Server timer primitives** — `ExamAttempt::getTimeElapsed()/hasTimeExpired()/getRemainingTime()` compute from `start_time` vs exam `total_time`; `time_expired` flag; `autoSubmitExpiredAttempts()` + scheduler (quiz categories only).
6. **Per-answer progressive saving** — `/student/exams/attempts/{id}/answer` (throttled), with completed/expired guards and question∈exam validation; non-study mode response contains **only** `answer_id` (no leak).
7. **Question snapshotting** — `StudentAnswer.question_snapshot` JSON + `answer_change_count`/`initial_selected_option_id` capture what the student saw at answer time.
8. **Rich result/report endpoint** — `getAttemptResult`: exam info, score, counts, per-question review (student answer, correct answer, points, explanation, course/chapter/topic/subtopic, difficulty/bloom/domain), academic breakdown (by_course/by_topic/by_bloom/by_difficulty/by_domain), `performance.passed` vs `exams.passing_percentage`. Student-scoped route.
9. **Flags** — `flagQuestion`/`getFlags` (question flagging, not integrity).
10. **Entitlement/mode enforcement server-side** — allowed-modes per exam, audience entitlement, gaming-requires-premium.

### Partially works / needs modification
1. **Timer unit mismatch (critical)** — `total_time` is minutes in seeders/factories/UI (60/120/180), but `hasTimeExpired()` compares `diffInSeconds() >= total_time`; QuizContentSeeder comments "SECONDS". For a 120-minute exam the attempt expires in ~120 seconds unless something compensates. Must normalize without breaking quiz categories.
2. **`PublicTestMode` guest flow** — client-only timer (60-min hardcoded default), client-side `calculateScore()` for display, `window._currentAttemptId` global, silent swallow of attempt-start failures, premium-modal side effects inside `handleSubmit`.
3. **Routed student Test Mode page** — client-side timer from `exam.duration*60`; answers only in React state, **no progressive persistence** despite the endpoint existing; **double-submission** (batch + final full payload); broken nav-highlight key (`answers[index+1]` vs `answers[question.id]`); no reload recovery (new attempt → 422 → generic error); submits `answer_text` for MCQs instead of `selected_option_id`; `time_taken` computed client-side.
4. **Expiration enforcement is quiz-scoped** — student `submitExam` marks `time_expired` but still auto-submits the late payload; public `submitAttempt` enforces expiry only for quiz categories.
5. **Pass/fail snapshot** — `passed` computed live from *current* `exams.passing_percentage`; pass mark used is not persisted on the attempt (spec §23/§49).
6. **Report gaps vs spec** — no "Not mentioned" normalization (absent metadata = null keys), no subtopic aggregation, no question-type analysis, no integrity section; `theme` doesn't exist anywhere (must render "Not mentioned" forever, by design).
7. **Academic breakdown counts unanswered as wrong** inside each bucket; spec wants unanswered distinguishable.
8. **CMS** — attempt list has no drill-down; `examAttemptApi.getResult` unused; no integrity UI (blocked on backend events).
9. **Frontend result pages** are quiz-engine-shaped; the general exam report endpoint isn't wired into any student UI.

### Broken (must fix as part of this work)
1. **No integrity-event mechanism at all** — no table/model/endpoint. (`UserActivityLog` is generic user-level; per-attempt typed events with metadata + question context are the clean fit per spec §48.)
2. **No fullscreen/visibility/copy/context-menu/keyboard handling in any routed Test Mode** (only Real Mode has partial handling).
3. **No network interruption handling** — answer-save failures silently dropped in both test pages; no retry/queue.
4. **No `expires_at` column** — expiry always derived from `start_time + total_time` (derivable is fine for authority; explicit column adds clarity/cheap queries).
5. **Guest duplicate-attempt edge** — public `startAttempt` has no ongoing-attempt guard.
6. **Batch answer route** (`/student/answers/submit`) lacks per-question exam-membership validation (final submit re-validates, so exploit window is limited to junk rows, but should validate).

---

## C. Security findings (current state)

| # | Finding | Severity | Status |
|---|---|---|---|
| C-1 | **Timer unit mismatch (seconds vs minutes)** — ✅ **FIXED (backend, 2026-09-12)**: attempts now carry an authoritative `expires_at` set from a unit-aware `Exam::getDurationSeconds()` (minutes by default; legacy quiz categories flagged `time_limit_unit_seconds`); `hasTimeExpired()`/`getRemainingTime()` read `expires_at`, legacy attempts self-derive on first check; index `idx_attempts_active_expiry` added; auto-submit job inherits the fix. Verified live + 6 feature tests (`AttemptTimerExpiryTest`) | Critical | ✅ Fixed |
| C-2 | `POST /questions/{id}/submit-answer` ("practice check") returns **correct answer + explanation** to any authenticated student for any question id — usable during an active test to look up keys | Critical ✅ FIXED | Attempt-aware guard added in `QuestionController::submitAnswer` + defense-in-depth in `AIAutoFillService::getOrGenerateExplanation`: both deny key data while the student has an active test/real_exam attempt (status started/in_progress, not expired) on any exam containing the question → 403. Verified live: active test → 403; expired → 200; study mode → 200; no attempt → 200. |
| C-3 | Student Test page submits answers **twice** (batch + final) and computes `time_taken` client-side | High | Fix |
| C-4 | Test pages never persist answers progressively → answers lost on reload/crash despite backend support | High | Fix |
| C-5 | No integrity events → no deterrence, no audit trail | High (spec-critical) | Implement |
| C-6 | Public guest `startAttempt` lacks ongoing-attempt guard | Medium | Fix |
| C-7 | `passed`/pass-mark not snapshotted on attempt (historical rewrite risk) | Medium | Fix (snapshot at submission) |
| C-8 | Batch answer route lacks question∈exam validation | Medium | Fix |
| C-9 | `PublicTestMode` renders client-computed score on results screen (display-only, but contradicts "frontend never authoritative") | Medium | Drive from server result |
| C-10 | `window._currentAttemptId` global — fragile, lost on reload | Medium | Replace with server-resolved resume |
| C-11 | Metadata exposure — questions endpoint leaks only safe fields ✓; `getAttemptResult` returns keys **after** completion ✓ (policy-compliant) | OK | Keep |
| C-12 | IDOR — verified 403 on attempt show/result/submit/answer for foreign attempts; admin endpoints role-gated | OK | Keep + add tests |
| C-13 | Encryption — `ConditionalEncryption` untouched; no second system needed | OK | Keep |

Leak-check performed against live API: `/exams/public/{id}/questions` returns `is_correct: never`, `explanation: null`, `answer: null`. ✓

---

## D. Reuse map (Phase 2 design on one page)

| Spec requirement | Existing asset to extend |
|---|---|
| Attempt lifecycle | `ExamAttemptController::startExam` + ongoing-guard (add guest guard to public variant) |
| Server timer | `ExamAttempt` time methods + `time_expired`; add unit normalization + `expires_at` + test-mode expiry enforcement at submit |
| Progressive answers | `/student/exams/attempts/{id}/answer` (make the student page use it; add option∈question validation) |
| Scoring | `ExamSubmissionService` (extend to snapshot pass mark + passed) |
| Pass/fail | `exams.passing_percentage` (extend `updateAttemptScore` to snapshot) |
| Report | `getAttemptResult` (extend: "Not mentioned" normalization, subtopic/type analysis, integrity section) |
| Integrity events | **New** `exam_attempt_events` table + model + `/student/exams/attempts/{id}/events` endpoint (spec §48 shape) |
| Anti-cheat UI | Real Mode's event handling as reference; new composable used by Test pages only |
| CMS report | `examAttemptApi.getResult` (already defined) + new detail page |
| Frontend resume | 422-with-attempt response from `startExam` → resume flow |

**Nothing requires a second scoring path, a second encryption system, or duplicate result endpoints.**

---

## Recommended implementation order (Phase 3+)

1. Backend: timer unit normalization + `expires_at` + test-mode expiry enforcement
2. Backend: `exam_attempt_events` migration/model/endpoint (+ rate limit)
3. Backend: pass-mark/`passed` snapshot in `updateAttemptScore`
4. Backend: practice-key-leak guard (C-2) + batch-route validation (C-8) + guest ongoing-guard (C-6)
5. Backend: report extension ("Not mentioned", subtopic/type analysis, integrity section)
6. Frontend: rework student Test page (progressive saves, single submit, resume on 422, server timer display, integrity composable, network recovery)
7. Frontend: comprehensive report page wired to `getAttemptResult` + guest `PublicTestMode` alignment
8. CMS: attempt detail page (overview + question analysis + integrity)
9. Tests: backend Feature tests (auth, IDOR, tampering, timer, scoring, leak), frontend Vitest for new logic, manual exam flow

## Verdict

**The skeleton of a secure system already exists and is better than expected** — server-side scoring, ownership checks, key-hiding, snapshotting, and a rich report endpoint are all real. The remaining work is targeted: fix the timer units, close the practice-key leak, persist answers progressively, add the integrity-event subsystem, snapshot pass/fail, normalize the report's "Not mentioned" rule, wire the report into the student UI, and add the CMS drill-down.

**STOPPING HERE per Phase 1 requirement — no risky changes until this audit is acknowledged.**
