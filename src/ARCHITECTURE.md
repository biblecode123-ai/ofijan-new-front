# Ofijan Frontend Architecture

## Overview

Three repositories work as one system:

- **ofijan-backend** — Laravel API (auth, exams, payments, subscriptions, short notes, study plans)
- **ofijan-cms** — Admin/encoder/teacher CMS (Next.js), writes through the same backend API
- **ofijan-new-front** — Student-facing app (Next.js App Router)

This document covers `ofijan-new-front`.

## Directory Structure

```
src/
├── app/                          # Next.js App Router
│   ├── page.tsx, exams/, ...     # Public routes (home, exams, quizzes, short-notes)
│   ├── student/                  # Student routes — gated by StudentProtectedLayout
│   │   ├── layout.tsx            # Auth gate; PUBLIC_SEGMENTS allowlist
│   │   ├── exam/                 # page.tsx mounts the StudentDashboard (exam hub)
│   │   │   └── [id]/             # Exam player routes (see "Exam System")
│   │   ├── dashboard/            # Legacy route — redirects to /
│   │   └── universities/         # Public segment — no auth required
│   ├── exam/[id]/                # Public (guest) exam player
│   └── api/                      # Next.js API proxy routes (e.g. /api/universities)
│
├── apps/                         # Feature domains
│   ├── exams/
│   │   ├── pages/
│   │   │   ├── ExamModeHandler   # Exam state machine (loading→instructions→active→completed)
│   │   │   ├── ExamModeSelection # Mode picker (student + public variants)
│   │   │   ├── StudentDashboard  # THE live student dashboard (single component)
│   │   │   ├── CategoryExamsPage / DepartmentExamsPage / ExamsCategoriesPage
│   │   │   └── PublicTestMode    # Guest exam experience
│   │   ├── pages/student/        # Payment, profile, performance, premium surfaces
│   │   └── pages/categories/     # Category landing pages
│   ├── home/                     # Home page, short notes, study materials
│   ├── universities/             # University explorer (list + detail)
│   └── ...                       # blog, opportunities, scholarships, tutor-messages
│
├── shared/                       # Cross-cutting concerns
│   ├── lib/
│   │   ├── apiClient.ts          # SINGLE API layer (all backend calls)
│   │   ├── apiTypes.ts           # Shared API request/response types
│   │   ├── config.ts             # API_BASE_URL constants
│   │   ├── runtimeListStore.ts   # Shared-list store factory (see below)
│   │   └── examCategories.ts     # Category metadata + visibility policy
│   ├── hooks/
│   │   ├── useQuizEngine.ts      # Quiz lifecycle state machine
│   │   ├── useAIExplanation.ts   # AI explanation fetching
│   │   ├── useExamCategories.ts / useDepartments.ts / useUniversities.ts
│   │   └── usePaymentUploadGate.ts / useOptimizedApi.ts / ...
│   ├── contexts/
│   │   └── AuthContext.tsx       # Auth state (user, token, login, logout, bootstrap)
│   └── components/               # Shared UI (Navbar, StudentLayout, SearchBar, ...)
├── features/                     # Feature modules
│   ├── blueprint/                # Blueprint flows (dept tree, readiness)
│   └── study-plan/               # Study-plan pages (main, create, today, progress)
│
└── styles/
    └── theme.css                 # Design tokens: ink/mist/line/gold/primary, dark mode
```

Blueprint and study-plan live as feature modules under `src/features/`, mounted
by routes under `src/app/` (e.g. `/student/study-plan` →
`features/study-plan/pages/StudyPlanMainPage`).

## Data Flow

```
Backend (Laravel)
    ↓ REST API  (Bearer token on every request)
apiClient.ts  (single fetch wrapper: fetchAPI → domain APIs)
    ↓
examCategories/departments/universities stores   |   component state   |   useQuizEngine
    ↓ shared-list fan-out                        |   page-scoped       |   quiz pages
UI components
    ↓ user actions
apiClient.ts → Backend
```

## Shared Reference Lists (categories, departments, universities)

Data every surface displays the same way flows through one owner per list:

```
runtimeListStore.ts   — core logic: module cache, 5-min TTL stale-while-revalidate,
  (createRuntimeListStore)  single in-flight dedup, listener fan-out, focus/visibility
                        revalidation, refresh(). Knows nothing about what it lists.
        ↑ built by
useExamCategories.ts / useDepartments.ts / useUniversities.ts
                      — each owns one store: fetcher (route + normalization),
                        fallback, and the public hook. Consumers import the store
                        (imperative load/refresh) or the hook (subscribed state).
        ↑ consumed by
Pages, dashboards, pickers — UI only; no private fetchers or label/icon maps.
```

Rules of this layer:

- **Policy lives in `examCategories.ts`** — category metadata (names, slugs,
  icons, colors) and the `isStudentFacingCategory` visibility rule. A new
  backend category or a visibility decision changes one file.
- **State has one owner** — a surface either subscribes to the store or reads a
  snapshot; it never keeps a second fetching copy of the same list.
- **Data flows one way**: store → consumers; writes go through `refresh()` /
  `refreshX()` (wired to CMS-driven backend cache-busting, not SPA pushes).
- **Query-parameterized fetching stays transport**: paged/filtered reads (e.g.
  Short Notes department pages) use `apiClient` methods directly — the shared
  stores are for the *full-list* concern only.

## API Layer (Single Source of Truth)

**File:** `src/shared/lib/apiClient.ts`

All backend communication goes through this file. Domain exports include:

| Export | Domain |
|--------|--------|
| `authAPI` | Login, register, profile, password reset |
| `examAPI` / `attemptAPI` | Exam listing, attempts lifecycle |
| `studentAPI` | Student dashboard, performance overview (`getPerformanceOverview(category?)` supports `?category=` scoping) |
| `paymentAPI` / `paymentApi` / `adminPaymentApi` | Plans, payment initiation, proof submission, admin approval |
| `quizEngineApi` / `dailyQuizAPI` | Quiz lifecycle |
| `studyPlanAPI` / `blueprintAPI` | Study plans CRUD, blueprint data |
| `studyMaterialAPI` / `shortNoteAPI` | Study materials, protected short notes |
| `leaderboardAPI` / `searchAPI` / `aiAPI` | Leaderboards, search, AI explanations |
| `blogAPI` / `scholarshipAPI` / `notificationAPI` / `adsAPI` / `templateAPI` | Content surfaces |
| `tutorMarketplaceApi` / `tutorMessageApi` | Tutor messaging (marketplace pages were removed; exports remain for the messaging surface) |
| `flattenValidationErrors` | Parse Laravel validation errors for display |
| `paymentErrorMessage` | User-friendly payment errors |
| `normalizePendingPayment` | Normalize payment response shapes |

`apiClient` (the default export) aggregates the domain APIs under one object.

## Exam System

**Core:** `src/apps/exams/pages/ExamModeHandler.tsx`

One component owns the whole exam state machine — there is no separate engine
hook anymore (`useExamEngine` was deleted with the superseded mode-page
architecture):

```
ExamModeHandler({ examId, mode })
  states: loading → instructions → active → paused → completed
  owns:    attempt lifecycle (start/submit via apiClient), questions,
           answers, timer, flagging, results rendering
```

Security model: student-facing question payloads never contain answer keys;
correctness is determined server-side on answer submission.

**Routes** (`src/app/student/exam/[id]/`):

| Route | Implementation |
|-------|----------------|
| `[mode]/page.tsx` | Catch-all: dynamically imports `ExamModeHandler` (`ssr: false`, ~300KB chunk) |
| `test/` | Dedicated test-mode page with submit-answer flow (free answer changes until submission) |
| `study/` | Dedicated study-mode page (submit-answer flow, `AIExplanationCard`, `QuestionFeedbackButton`) |
| `gaming/`, `real-exam/`, `real-mode/` | Dedicated mode pages on the same apiClient contracts |
| `select-mode/` | `ExamModeSelection` (student variant) |

Guests play through `src/app/exam/[id]/page.tsx` → `PublicTestMode`.

## Auth Flow

1. **AuthContext** (`src/shared/contexts/AuthContext.tsx`) owns user state,
   persists the token in `localStorage('token')`, and rehydrates via
   `bootstrap()` on mount.
2. **apiClient** attaches the token on every request via `fetchAPI()`.
3. **401 responses are logged, not redirected** — `apiClient` never navigates.
4. **Route protection lives in layouts**: `StudentProtectedLayout`
   (`src/app/student/layout.tsx`) redirects unauthenticated visitors away from
   `/student/*`. The `PUBLIC_SEGMENTS` allowlist (currently
   `/student/universities`) opts public features living under `/student` out of
   the gate.

That last point is a deliberate rule learned the hard way: when the navbar
shows a `/student/...` route to signed-out visitors, that segment must be in
`PUBLIC_SEGMENTS` — otherwise the page loads and instantly bounces home.

## Performance

- **Lazy loading:** `ExamModeHandler` is dynamically imported with `ssr: false`
  and a loading shell; recharts and other heavy dependencies load per-route.
- **Route-level code splitting** via the App Router.
- **Dead code is actively removed** — audits (May–Sep 2026) deleted the unused
  admin/tutor/old exam-mode/old dashboard subtrees, 47 unused shadcn ui-kit
  components, and one-off leftovers (`PublicExamBrowser`, `MathContent`,
  `googleAuth`, `useApi.ts`). Reachability is checked from all App Router entry
  points before new abstractions are added.

## Key Decisions

1. **One API file, not many modules** — `apiClient.ts` is large but every
   consumer imports from one place. Splitting into `api/exams.ts`,
   `api/payments.ts`, etc. adds import complexity without proportional clarity
   gain at current scale.

2. **Exam state in the handler, not a hook or context** — exam state is
   page-scoped. `ExamModeHandler` owns it once; mode-specific pages add their
   own flows on the same API contracts. The previous three-mode + shared-engine
   architecture was replaced by this and the dead engine hook was deleted.

3. **One live dashboard** — `StudentDashboard.tsx` is the only student
   dashboard component, mounted at `/student/exam` (the exam hub;
   `/student` and `/student/dashboard` are legacy redirects to `/`). It reads
   shared stores for categories/departments and adds personal stats
   (`/student/performance/overview`, quiz-scoped count via `?category=quiz`)
   only for signed-in users. The old `StudentDashboardPage → Client` split and
   its section components are deleted.

4. **Route protection in layouts, auth errors stay data** — pages and hooks
   handle 401s as data; navigation decisions belong to the route layouts.

5. **Design tokens over per-component colors** — `styles/theme.css` defines
   `ink/mist/line/gold/primary` (light + dark) with a `font-display` utility;
   surfaces consume semantic classes instead of raw Tailwind palette colors.
