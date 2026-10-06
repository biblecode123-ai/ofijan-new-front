# AUTH_AUDIT.md — Ofijan Telegram Login + Email Verification

Cross-repository audit performed before implementation (Phase 33A / Phase 34 mandate).
Scope: `ofijan-backend`, `ofijan-cms`, `ofijan-new-front`. All evidence gathered from
source on disk; **no code was modified during this audit**. Backend and CMS were read
as read-only workspaces (they sit outside the front-end project root).

---

## Verdict up front

Ofijan already has roughly **70% of the required infrastructure**. The correct strategy
is to **extend the existing auth stack**, not to build a parallel one:

- **Auth framework**: Laravel 9 + Sanctum 3.3, bearer tokens in `personal_access_tokens`, `auth:sanctum` guard.
- **Social login exists**: a full Google stack (Socialite redirect flow + a mobile variant) — including link/unlink/conflict handling and a password-required-before-unlink rule that Telegram must mirror.
- **Telegram already integrated**: bot token + webhook secret configured, a webhook controller with secret-token validation, and a *notification-focused* link-code flow (`generateTelegramLinkCode` → user sends code to bot → `telegram_user_id` stored on `users`).
- **What's missing for this feature**: server-verified Telegram *login* widget payloads, true email verification (there is an `email_verified` boolean but nothing ever sends a verification email), and a `telegram_accounts`-style separation of identity metadata.

There is also a **live critical finding** (empty webhook secret) and a **critical precedent problem** (unverified Google mobile login) that materially affect the design.

---

## 1. Current architecture

| Aspect | Finding | Evidence |
|---|---|---|
| Backend framework | Laravel 9, Sanctum 3.3, Socialite 5.25 installed | `ofijan-backend/composer.json` |
| Token model | Sanctum personal access tokens, abilities per token | `AuthController::login` (abilities list), `logout` revokes `currentAccessToken` |
| Route architecture | `/api` entry → legacy + `/api/v1/*` modules; **both** mounted (dual registration) | `routes/api.php`, `routes/api/v1.php` aggregator, `routes/api/legacy.php` |
| Auth controllers | **Two generations live simultaneously**: `App\Http\Controllers\AuthController` (root, 394 lines) and `App\Http\Controllers\Api\V1\Auth\AuthController` (442 lines). Both register/login/profile flows exist. | both files; `routes/api/legacy.php:208-212`, `routes/api/v1/auth.php:14-22` |
| Social auth | Google: redirect + callback + mobile + link/unlink/check — routed in **both** legacy and v1 | `routes/api/legacy.php:219-221`, `routes/api/v1/auth.php:30-45` |
| Telegram infra | `TelegramWebhookController` (webhook + setWebhook), `TelegramService` (bot API, exam-in-bot, link-code handling), campaigns table, study-reminders controller | `app/Http/Controllers/TelegramWebhookController.php`, `app/Services/TelegramService.php` |
| Frontend auth | Next.js client-side auth: `AuthContext` hydrates from `localStorage` (`user` + `token`), server validation deferred; token sent as `Authorization: Bearer` on every API call | `src/shared/contexts/AuthContext.tsx` (bootstrap at ~line 132) |
| Frontend API | Single `apiClient.ts` (`fetchAPI` wrapper), plus Next.js proxy routes under `src/app/api/auth/*` (`login`, `register`, `logout`, `me`, `change-password`, `google`) | `src/shared/lib/apiClient.ts:273-300`, `src/app/api/auth/` |
| CMS auth | Separate Next.js app consuming the same backend API; role-based UI gating (`admin`/`encoder`/`teacher`/`staff`), auth store + `auth-check.ts` guards. Students never log into CMS by design. | `ofijan-cms/src/store/auth-store.ts`, `src/lib/auth-check.ts:20-58` |

## 2. Authentication flow (as-is)

```
Register:  POST /register (throttle:register / 3,1)
           → RegisterRequest validation → User::create (is_active=true)
           → Sanctum token → Telegram admin notification → UserResource
Login:     POST /login (throttle:login / 5,1)
           → Auth::attempt → is_active check → token with abilities → UserResource
Session:   Bearer token on every request; GET /user (legacy) / GET /profile|/auth/me (v1)
Password:  POST /forgot-password → Laravel Password::sendResetLink
           POST /reset-password → Password::reset + revoke all tokens
Logout:    POST /logout → revoke current token; POST /logout-all → revoke all
```

## 3. User database structure

`users` table (`2026_06_03_000002_create_users_table.php` + later migrations):

- `email` — `string, unique` (DB-level uniqueness exists — Scenario 3 already protected)
- `password` — hashed; Google-created users get `Str::random(24)`
- `role` — enum column (`admin|encoder|student`) **plus** a separate `roles` table + `role_id` relation (dual role system)
- `email_verified` — **boolean/integer** (from `add_google_fields` migration), set `true` by every Google path; **no `email_verified_at`, no verification email is ever sent**
- `google_id` — nullable, from social migration
- `telegram_username`, `telegram_chat_id` — nullable strings from the *original* migration
- `telegram_user_id` — nullable + **unique** (from `add_telegram_fields` migration) — good: DB-level duplicate protection for Telegram identity already exists
- `telegram_link_code`, `telegram_link_expires_at` — link-code flow (30-min expiry)
- `is_active`, premium fields, phone, university/dept, soft deletes (`SoftDeletes` on model)

**Model** (`app/Models/User.php`): `HasApiTokens`, `Notifiable`, `SoftDeletes`; casts `email_verified_at => datetime` (line 140) even though the column is actually `email_verified` boolean — a latent inconsistency; `hasLinkedTelegram()` treats *either* `telegram_user_id` or `telegram_chat_id` as "linked" (line ~451).

## 4. Email verification status

**Effectively absent.** `email_verified` is only ever written by Google flows (`=> true`). Registration never sets it (stays false/0), no mail is sent on registration, no verification endpoint exists, `UserResource` does not expose verification status. The `Notifiable` trait is present, so Laravel's native `MustVerifyEmail` + `sendEmailVerificationNotification()` can be adopted with a column-compatible migration (add `email_verified_at`, backfill from `email_verified`).

## 5. Email infrastructure

- SMTP configured in `.env.example` (`MAIL_MAILER=smtp`, mailgun host placeholder, `MAIL_FROM_ADDRESS=hello@ofijan.com`); local `.env` has `MAIL_USERNAME` **SET** (presence-checked only — values never read during this audit).
- `QUEUE_CONNECTION=redis` in `.env.example` — mail can queue, but a queue worker must run in production (deployment dependency).
- Password reset already uses Laravel's `Password::sendResetLink` → a working transactional email path exists and will be reused for verification mail.
- ⚠️ Production SMTP *deliverability* is unknown (which provider is actually configured) — flagged as a stop-condition check before relying on verification emails.

## 6. Telegram / social authentication status

**Telegram (exists, notification-oriented):**
- `POST /api/telegram/webhook` — validates `X-Telegram-Bot-Api-Secret-Token` header against `services.telegram.webhook_secret` (good pattern), delegates to `TelegramService::handleUpdate`.
- Link flow: `GET /user/telegram-link-code` (authenticated, `UserController::getTelegramLinkCode` at line 485, both root and V1 variants) returns a 6-digit code; user sends it to the bot; `handleLinkingCode` (TelegramService ~line 262) binds `telegram_user_id` + `telegram_chat_id` and clears the code.
- `config/services.php:42-45` — `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (no defaults).
- Local `.env`: `TELEGRAM_BOT_TOKEN` **SET**, `TELEGRAM_WEBHOOK_SECRET` **EMPTY** (see Finding F-1).
- `TELEGRAM_BOT_NAME` exists in `.env` but only `TELEGRAM_BOT_TOKEN`/`TELEGRAM_WEBHOOK_SECRET` are in `.env.example` — bot username config is ad hoc.
- **No Telegram *login* flow exists** — the bot link flow is for bot notifications/exams, not authentication. `POST /auth/telegram` does not exist anywhere.

**Google (exists, two generations):** root controller (routed at legacy `/auth/google*`) and `Api/V1/Auth/GoogleAuthController` (routed at v1) — near-duplicate logic. Includes link/unlink with `PASSWORD_REQUIRED` guard, conflict codes (`GOOGLE_ALREADY_LINKED`, `GOOGLE_EMAIL_CONFLICT`), and `checkGoogleLink` pre-validation. The mobile path has a critical flaw (Finding F-2).

## 7. Frontend authentication architecture

- `AuthContext` — one source of truth; hydrates `user` from `localStorage` synchronously, validates against `/api/auth/me` deferred; explicit 401 clears session, transient errors never destroy it. `logout()` clears token+user and remembers email.
- `authAPI` in `apiClient.ts` — `login`, `register`, `getProfile`, `updateProfile`, `changePassword`; register persists `token` to localStorage directly.
- Login page already has a Google button pattern (fetch `${API_URL}/auth/google` → redirect) — the exact seam where "Continue with Telegram" belongs.
- Proxy routes under `src/app/api/auth/*` exist for `login/register/logout/me/change-password/google`.
- Frontend never decides account linkage — good; linkage is a backend concern in all existing flows.

## 8. CMS authentication architecture

- CMS is a separate Next.js app; `authApi` from `@/lib/api`; role-based redirects (`auth-check.ts` maps roles → `/admin|/encoder|/teacher` paths); `auth-store` handles token-expiry with a post-login cooldown.
- Same backend users table (staff roles come from the same `role` enum / roles table).
- **Implication**: a Telegram-authenticated session must never be issu-able for a privileged role without explicit design — the backend login issuance must restrict Telegram login to `student`-role users (Finding F-8, Phase 15).

## 9. Security issues

| # | Severity | Finding |
|---|---|---|
| F-1 | **CRITICAL** | `TELEGRAM_WEBHOOK_SECRET` is EMPTY in local `.env`. `TelegramWebhookController::handleWebhook` compares `$request->header(...) !== $secret` — an empty config secret means **any POST with no header matches** → anyone can forge webhook updates (link codes, exam callbacks). Must be set before any Telegram login work touches the webhook. Evidence: `TelegramWebhookController.php:40-47`, `.env` key check (name-only, value not read). |
| F-2 | **CRITICAL (precedent)** | `POST /auth/google/mobile` (`GoogleAuthController::handleGoogleMobile`) trusts client-supplied `google_id`, `email`, `name` with **no token verification**, then **auto-links by email match and logs the user in**. Anyone can POST any victim's email + arbitrary google_id and receive a valid Sanctum token for that account. Phase 10 explicitly forbids this pattern for Telegram; it already exists for Google. Evidence: `GoogleAuthController.php:22-118`. |
| F-3 | HIGH | Registration (`RegisterRequest` allows `telegram_username`/`telegram_chat_id`) and `updateProfile` (`AuthController::updateProfile`) write client-supplied Telegram fields with zero verification — an attacker can claim another person's `telegram_chat_id` and receive that user's bot messages (bot is used for exams/notifications). Evidence: `RegisterRequest.php:52-61`, `AuthController.php:214-235`. |
| F-4 | HIGH | `forgotPassword` uses `exists:users,email` and returns 422 "We could not find a user with that email" — **email enumeration** on a public, throttled-but-real endpoint. Evidence: `AuthController.php:295-315`. |
| F-5 | MEDIUM | `email_verified` boolean is set to `true` by all Google paths; there is no `email_verified_at`, so the "verification must expire/tamper-resist" requirement has no substrate yet, and the model casts a nonexistent column (`User.php:140`). |
| F-6 | MEDIUM | Password *reset* min length is 8 while *change* enforces 12 + complexity — inconsistent policy. Evidence: `AuthController.php:341` vs `:265-272`. |
| F-7 | MEDIUM | Login tokens carry a fixed ability list, but Google login paths issue tokens with **no abilities** and registration tokens with **no abilities** (`createToken('auth_token')` bare) — inconsistent ability enforcement; verify middleware does not check abilities anywhere found. |
| F-8 | MEDIUM | No role restriction on social login issuance: a hypothetical Telegram login must refuse `admin`/`encoder` roles; today nothing structural prevents a privileged user from social-session issuance (Google has the same gap; CMS depends on `role` from the same table). |
| F-9 | LOW | Duplicate controller generations (root vs `Api/V1`) for Auth + Google — drift risk; the new Telegram endpoints must go in **v1 only** and not repeat this. |
| F-10 | LOW | `setWebhook` endpoint authenticates via `?secret=` query param comparison — secret can leak into logs/history; header-only or CLI-command preferred. |

## 10. Duplicate-account risks

- **Protected already**: `users.email` is DB-unique; `users.telegram_user_id` is DB-unique (added by migration). Scenario 3 (duplicate registration) and Scenario 2 (Telegram on two accounts) hit hard DB constraints — the app must surface 409s rather than rely on them silently.
- **Risk R-1**: the bot link flow (`handleLinkingCode`) does `User::where('telegram_link_code', ...)` **without checking whether that Telegram ID is already linked to another account** — binding overwrites `telegram_user_id` silently, effectively *transferring* the Telegram identity. Phase 7 Case C forbids this.
- **Risk R-2**: registration accepting `telegram_username`/`telegram_chat_id` creates unverified Telegram bindings at account creation — two accounts can hold the same `telegram_username` (not unique; only `telegram_user_id` is).
- **Risk R-3**: `hasLinkedTelegram()` returns true on `telegram_chat_id` alone — "linked" semantics are ambiguous between *notification target* and *authentication identity*. The feature must define these as distinct concepts.

## 11. Duplicate API calls (frontend, Phase 27/28)

- Bootstrap fetches `/api/auth/me` on load; dashboard pages then call `getProfile`/stats separately — acceptable, but the new Telegram status must ride the **existing** `/profile` + `UserResource` payload (add fields there), **not** a separately-polled `GET /auth/telegram/status` from every page.
- No auth-refresh loop exists (tokens are long-lived Sanctum) — nothing to double up; keep it that way.

## 12. Required migrations (minimum)

1. Add `email_verified_at TIMESTAMP NULL` to `users`; **backfill** `email_verified_at = now()` where `email_verified = 1` (transition strategy — existing users are never locked out); keep `email_verified` in sync or deprecate after full rollout.
2. Add `telegram_accounts` table per Phase 3 (`user_id` FK, `telegram_user_id` **unique**, username/first/last/photo metadata, `linked_at`), then **migrate existing `users.telegram_user_id`/`telegram_username` rows into it** and retain the `users` columns read-only during a deprecation window (the bot link flow writes them today).
3. No changes to email/password/role columns. Nothing dropped. Fully additive, nullable → backward compatible (Phase 31 satisfied).

> Design tension, resolved in the plan: the prompt prefers a `telegram_accounts` table, but the live ecosystem (bot link flow, registration, UserResource, `hasLinkedTelegram`) reads/writes `users.telegram_*`. Recommended: create `telegram_accounts` as the *authentication identity* source of truth, keep `users.telegram_chat_id` as the *notification target* the bot already uses, and stop writing `users.telegram_user_id` — with the sync handled in one service class.

## 13. Required APIs (new, v1 conventions, following existing naming)

```
POST /v1/auth/telegram                          # verify payload → login linked user (or 404-style "unknown identity" for Phase 9 choice)
POST /v1/auth/telegram/link                     # authenticated: link verified payload to current user (Cases A/B/C)
DELETE /v1/auth/telegram                        # authenticated: unlink (password-or-verified-email required first — mirror Google's PASSWORD_REQUIRED rule)
GET  /v1/auth/email/verify/{id}/{hash}          # Laravel native VerifyEmailHash — signed, expiring
POST /v1/auth/email/verification-notification   # authenticated + throttle(429) resend
```
Plus: expose `email_verified` (bool from `email_verified_at`) and `telegram_linked` in `UserResource` (one place — Phase 28).

## 14. Required frontend changes

1. `AuthContext`/`User` type: add `email_verified`, `telegram` connection fields (from UserResource).
2. Login page: "Continue with Telegram" — Telegram **Login Widget** rendering (bot username from `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`), posting the widget payload to `POST /v1/auth/telegram`; on "unknown Telegram identity" → route into existing register/login UI with the payload held server-side-proof (payload re-verified on every submission; frontend never asserts identity).
3. Profile/security: Telegram connect/disconnect card reusing the widget; unverified-email banner with resend + cooldown (per 12.2); verification success route handling signed redirect back.
4. Proxy route addition under `src/app/api/auth/telegram` mirroring the existing proxy pattern.

## 15. Required CMS changes

Minimal (Phase 14): user-management table gains `Email verified` and `Telegram` status columns sourced from the same backend admin users endpoint (`AdminController::getAllUsers` — extend its resource, don't add a new one). No admin Telegram login. No secrets in CMS.

## 16. Risks

| Risk | Mitigation |
|---|---|
| Empty webhook secret is exploitable *today* | Fix before/with feature work; feature does not depend on webhook, but the bot surface must not be left bypassable |
| Google mobile endpoint is an auth bypass | Out of this feature's scope but should be tracked as its own urgent fix; do **not** replicate for Telegram (Phase 10) |
| Mail deliverability unknown in production | Stop condition 3 — confirm SMTP provider/deliverability before verification rollout; feature-flag verification enforcement |
| Locking out existing unverified users | Backfill `email_verified_at` for `email_verified=1`; soft introduction: warn-first UI, no hard gate initially (Phase 0.3) |
| Queue worker not running → verification emails silently lost | Document + health-check; or send synchronously initially given low volume |
| Dual route generations | Implement in v1 only; legacy untouched |
| Role escalation via social login | Telegram login issuance restricted server-side to `role_slug === 'student'` |

## 17. Recommended implementation plan (Phase 33 order)

- **A** (this document) → review, answer the three stop-condition questions: (1) bot configured? token SET ✓, bot username needs `.env` normalization; (2) mail production config? — **needs owner confirmation**; (3) adopt `email_verified_at` strategy above? — **needs product sign-off on soft vs hard verification gates**.
- **B Backend**: migration(s) → `TelegramVerificationService` (hash algo per Phase 6, timing-safe `hash_equals`, `auth_date` freshness window configurable) → endpoints (Section 13) → throttle definitions in `RouteServiceProvider` (reuse `login`-style limiters) → security logging (Phase 21 names) → feature tests mirroring Phase 23 list.
- **C CMS**: status columns only.
- **D Frontend**: Section 14 items.
- **E/F Integration + regression**: Phase 22 scenario table executed against a seeded DB; regression checklist over exams/premium/payments/study-plan/short-notes (auth changes are additive — the regression risk is confined to `UserResource` shape, `RegisterRequest`, and the users table).

---

*Audit evidence paths are relative to each repository root. Nothing in `ofijan-backend` or `ofijan-cms` was modified. `ofijan-new-front` was not modified during this audit phase. Implementation (Phase 33 B→F) begins only after the three Phase-A sign-off questions above are answered.*
