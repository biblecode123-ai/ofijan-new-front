# Ofijan Frontend Architecture

## Overview

Three repositories work as one system:

- **ofijan-backend** — Laravel API (auth, exams, payments, quizzes, leaderboards)
- **ofijan-cms** — Admin/teacher CMS (Next.js)
- **ofijan-new-front** — Student-facing app (Next.js)

This document covers `ofijan-new-front`.

## Directory Structure

```
src/
├── app/                          # Next.js App Router pages
│   ├── (public)/                 # Public routes (home, exams, login)
│   ├── student/                  # Student-protected routes
│   └── api/                      # Next.js API routes (proxy to backend)
│
├── apps/                         # Feature domains
│   ├── exams/                    # Exam system (modes, categories, profiles)
│   │   ├── pages/
│   │   │   ├── ExamModeHandler   # Thin router → delegates to mode components
│   │   │   ├── TestMode          # UI only (owns timer, submit, results)
│   │   │   ├── GamingMode        # UI only (owns streak, game-over, 20s timer)
│   │   │   └── StudyMode         # UI only (owns AI explanation, feedback)
│   │   └── components/
│   ├── home/                     # Home page, short notes, study plans
│   ├── admin/                    # Admin dashboard (lazy-loaded charts)
│   └── ...                       # Blog, scholarships, universities
│
├── shared/                       # Cross-cutting concerns
│   ├── lib/
│   │   ├── apiClient.ts          # SINGLE API layer (all backend calls)
│   │   ├── apiTypes.ts           # All TypeScript types for API responses
│   │   ├── config.ts             # API_BASE_URL, API_BASE_URL_WITH_VERSION
│   │   └── auth/                 # Auth utilities
│   ├── hooks/
│   │   ├── useExamEngine.ts      # Shared exam state machine (data, timer, nav)
│   │   ├── useQuizEngine.ts      # Quiz engine hook
│   │   ├── useAIExplanation.ts   # AI explanation hook
│   │   └── usePremiumPromo.ts    # Premium upsell hook
│   ├── contexts/
│   │   └── AuthContext.tsx       # Auth state (user, token, login, logout)
│   └── components/               # Shared UI components
│
└── features/                     # Feature modules (blueprint, study-plan)
```

## Data Flow

```
Backend (Laravel)
    ↓ REST API
apiClient.ts (single fetch wrapper + auth token)
    ↓ Domain exports: examAPI, paymentApi, quizEngineApi, etc.
useExamEngine / useQuizEngine / component state
    ↓ State + actions
UI Components (TestMode, GamingMode, StudyMode)
    ↓ User interaction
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
  `refreshX()` (wired today to CMS-driven backend cache-busting, not SPA pushes).
- **Query-parameterized fetching stays transport**: paged/filtered reads (e.g.
  Short Notes department pages) use `apiClient` methods directly — the shared
  stores are for the *full-list* concern only.

## API Layer (Single Source of Truth)

**File:** `src/shared/lib/apiClient.ts`

All backend communication goes through this file. It exports:

| Export | Domain |
|--------|--------|
| `authAPI` | Login, register, profile |
| `examAPI` | Exam listing, CRUD |
| `attemptAPI` | Exam attempts |
| `studentAPI` | Student dashboard, exams by category |
| `paymentApi` | Payment initialization, proof submission, subscription |
| `adminPaymentApi` | Admin payment management |
| `quizEngineApi` | Quiz lifecycle (list, start, save, submit, results) |
| `leaderboardAPI` | Leaderboard data |
| `tutorMarketplaceApi` | Tutor browsing, applications |
| `tutorMessageApi` | Student-tutor messaging |
| `studyPlanAPI` | Study plans CRUD |
| `blueprintAPI` | Blueprint management |
| `aiAPI` | AI question explanations |
| `publicExamsApi` | Public exam browsing |
| `flattenValidationErrors` | Utility: parse Laravel validation errors |
| `paymentErrorMessage` | Utility: user-friendly payment errors |
| `normalizePendingPayment` | Utility: normalize payment response shapes |

## Exam Engine (State Machine)

**File:** `src/shared/hooks/useExamEngine.ts`

Owns: exam data, questions, attempt lifecycle, answer tracking, timer, navigation.

```
useExamEngine({ examId, mode })
  → { exam, questions, answers, timeLeft, currentQuestionIndex, ... }
  → { selectAnswer, nextQuestion, prevQuestion, submitExam, ... }
```

Mode components (TestMode, GamingMode, StudyMode) consume this hook and add only mode-specific UI and behavior (streaks, AI explanations, game-over states).

## Auth Flow

1. **AuthContext** (`src/shared/contexts/AuthContext.tsx`) owns user state
2. **Token** stored in `localStorage('token')`
3. **apiClient** reads token on every request via `fetchAPI()`
4. **401 response** → `handleAuthError` → logout → redirect to `/`

## Performance

- **Lazy loading:** Exam modes, recharts, heavy components use `next/dynamic`
- **Code splitting:** Route-level splitting via App Router
- **No dead code:** `useApi.ts` (964 lines) deleted — was unused
- **Single API layer:** `api.ts` (726 lines) merged into `apiClient.ts` — no dual fetch wrappers

## Key Decisions

1. **One API file, not many modules** — `apiClient.ts` is large but every consumer imports from one place. Splitting into `api/exams.ts`, `api/payments.ts` etc. adds import complexity without proportional clarity gain at current scale.

2. **Exam engine as a hook, not a context** — Exam state is page-scoped, not app-scoped. A hook gives each mode component its own state instance without context provider overhead.

3. **Mode files own their UI** — TestMode, GamingMode, StudyMode each render differently. They consume `useExamEngine` for shared logic but own their presentation. This keeps each mode independently modifiable.
