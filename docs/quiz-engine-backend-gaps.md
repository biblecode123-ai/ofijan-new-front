# Quiz Engine — Backend Gaps (found during live testing, 2026-09-17)

Tested against: `https://ofijan.barakaagroplc.com/api/v1` (production), authed as a premium student.

---

## 1. `GET /quizzes/my/profile` returns HTML instead of JSON — BROKEN

**Observed:**

```
GET /api/v1/quizzes/my/profile   (Authorization: Bearer <valid token>, Accept: application/json)
→ 200, Content-Type: text/html; charset=UTF-8
→ body starts with: <!DOCTYPE html> <html lang="en"> ...
```

**Diagnosis:** the sibling routes under the same prefix work fine with the same token, so
this is **not** an auth problem — the route is falling through to the SPA/catch-all web
route. The route is either not registered, or registered under a different path/method:

| Route | Status | Content-Type |
|---|---|---|
| `GET /quizzes/my/profile` | 200 | **text/html** ❌ |
| `GET /quizzes/my/streak` | 200 | application/json ✅ |
| `GET /quizzes/my/xp-history?limit=5` | 200 | application/json ✅ |
| `GET /quizzes/attempts/<bogus-id>` | 404 | application/json ✅ (proof the API 404 path exists) |

**Impact:** the `/quizzes` page header (XP Today, League, Current Streak, lifetime quiz
stats strip) never populates — the frontend silently degrades to zeros/placeholder "…".

**Expected response contract** (as consumed by `QuizEngineMeProfile` in
`src/shared/lib/apiTypes.ts`):

```jsonc
{
  "success": true,
  "data": {
    "lifetime_xp": 0,
    "xp_earned_today": 0,
    "rank_all_time": null,          // optional
    "rank_daily": null,             // optional
    "streak": {
      "current_streak": 0,
      "longest_streak": 0,
      "is_at_risk": false,
      "last_active_date": null      // consumed via /quizzes/my/streak shape
    },
    "my_league": null,              // { id, name, ... } | null
    "next_league": null,
    "xp_to_next_league": null,
    "stats": {                      // optional; null hides the stats strip
      "quizzes_completed": 0,
      "questions_answered": 0,
      "correct_answers": 0,
      "overall_accuracy": 0
    }
  }
}
```

Fix on the backend: register the `myProfile` controller action (e.g.
`Route::get('quizzes/my/profile', [QuizController::class, 'myProfile'])` in the
**api** middleware group, above any catch-all), matching the existing
`quizzes/my/streak` route group.

---

## 2. No quizzes published — list endpoints return empty

```
GET /api/v1/quizzes?page=1        (authed, premium) → { total: 0, data: [] }
GET /api/v1/quizzes/public?page=1 (guest)           → { total: 0 }
GET /api/v1/quizzes?page=1&status=all                 → { total: 0 }
```

Not an audience-filter issue (guest list is also empty) — the quiz exam category
simply has no published quizzes right now. Once a quiz is published via the admin
panel, the premium flow can be tested end-to-end:

1. Start → `POST /quizzes/{id}/start` (premium gate returns `INSUFFICIENT_ENTITLEMENT`
   for non-entitled users — to be verified)
2. Answer in gaming mode at `/student/exam/{examId}/gaming`
3. Submit → `POST /quizzes/attempts/{attemptId}/submit`
4. Result → `GET /quizzes/attempts/{attemptId}/result`; XP/streak via
   `my/profile` (once fixed) or `my/streak`
