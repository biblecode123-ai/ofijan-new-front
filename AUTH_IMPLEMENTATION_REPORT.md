# AUTH_IMPLEMENTATION_REPORT.md — Ofijan Email Verification + Password Reset + Telegram Login

Companion to `AUTH_AUDIT.md` (Phase A). Documents every change made across
`ofijan-backend`, `ofijan-cms`, and `ofijan-new-front` to implement the
authentication feature — extending the **existing** Sanctum architecture
(Laravel 9, bearer tokens, `users` table, v1 route modules), never adding a
parallel auth system.

Commit status as of this report:

| Repo | Committed | Working tree |
|---|---|---|
| `ofijan-backend` | `86d7664` (security), `cadf830` (Phase B), `28638c1` (admin status fields) | verification dispatch + email branding + reset-URL fix + F-3 admin leftovers + `tests/Feature/Auth/AuthFlowsTest.php` |
| `ofijan-new-front` | skeleton/dep/audit work only | all Phase D + this phase's UI (uncommitted) |
| `ofijan-cms` | — | Phase C columns (uncommitted) |

---

## 1. Database changes

All additive, backward-compatible; no existing column is dropped or rewritten.

| Migration | Purpose |
|---|---|
| `2026_09_14_000001_create_telegram_accounts_table` | Auth identity table: `user_id` FK → `users.id`, DB-unique `telegram_user_id`, profile metadata (`telegram_username`, `telegram_first_name`, `telegram_last_name`, `telegram_photo_url`), `linked_at`, `authed_at`. On migrate it **adopts existing bot-linked identities** from `users.telegram_user_id` so no user must re-link. |
| `2026_09_14_000002_add_email_verified_at_to_users_table` | Real verification timestamp. **Backfills** from the legacy `email_verified` boolean (Google-created users keep verified status; nobody is locked out). |

Untouched by design: passwords, `users.telegram_chat_id` (notification
channel), subscriptions, payments, exam attempts, soft deletes.

## 2. API changes (v1 namespace only; legacy routes untouched)

| Method & path | Auth | Behavior |
|---|---|---|
| `POST /api/v1/auth/telegram` | public, `throttle:5,1` | Verifies the Telegram widget payload server-side; linked+active+student user gets a Sanctum token; unknown identity → `200 {telegram_known:false}` (**never auto-registers**); inactive → 403; privileged roles → 403 (Phase 15). |
| `POST /api/v1/auth/telegram/link` | sanctum, `throttle:5,1` | Cases A/B/C: new link / idempotent / **409 when owned by another user** (never transfers). Soft email-verification gate (403) unless the user has a linked Google account. |
| `DELETE /api/v1/auth/telegram` | sanctum, `throttle:5,1` | Unlink; refused (422) when it would remove the user's last login method. |
| `GET /api/v1/auth/telegram/status` | sanctum | UI state for the profile card. |
| `GET /api/v1/auth/email/verify/{userId}/{hash}` | public, `signed` | Signed + expiring (60 min) + hash-bound to the email; idempotent on reuse; 400 wrong hash, 403 expired. |
| `POST /api/v1/auth/email/verification-notification` | sanctum, `throttle:verification-resend` (3/hour/user) | Resend; `already_verified` reported when applicable. |
| `POST /api/v1/register` (+ `/register/promoter`, root equivalents) | `throttle:3,1` | Now also dispatches the verification email (queued, failure-tolerant). |
| `POST /api/v1/forgot-password`, `POST /api/v1/reset-password` | `throttle:3,1` / `throttle:5,1` | Unchanged contracts (already enumeration-safe per F-4); reset now emails a **frontend** link and still revokes all sessions. |

`UserResource` now exposes `email_verified`, `email_verified_at`,
`telegram_linked`, `telegram` — one payload, so the SPA needs **no extra
verification/Telegram-status polling** (spec #27). `AdminController::getAllUsers`
returns the same two booleans for the CMS table.

## 3. Email verification

- Built on Laravel's `URL::temporarySignedRoute` (60 min, `auth.verification.expire`),
  hash = `sha1(email)` — tamper-proof, expiring, single-purpose.
- `App\Notifications\Auth\VerifyEmail` produces a **SPA** link:
  `{APP_FRONTEND_URL}/verify-email?id&hash&expires&signature`; the page calls
  the signed API endpoint itself (no web session required). Without
  `APP_FRONTEND_URL` it falls back to the API URL.
- **Queued** (`ShouldQueue`) — rides the existing `redis` queue setup.
- Dispatched at every registration site: V1 `register`, V1 `registerPromoter`,
  root `register`. Mail failure is logged and never blocks registration.
- Verification and password reset are **independent** (spec #11): resetting a
  password does not populate `email_verified_at` (asserted by test).

## 4. Password reset

- Uses the **existing** Laravel `Password` broker end to end: hashed, single-use,
  60-minute tokens in `password_resets`, 60-second per-email throttle, unknown
  emails answered with the identical generic message (F-4 — no
  `exists:users,email` anywhere; verified by sweep, including `resetPassword`).
- `User::sendPasswordResetNotification` now builds the reset link on the
  **frontend origin** (`app.frontend_url`) → `/reset-password?token&email`,
  landing on the new SPA page instead of the backend host.
- `App\Notifications\ResetPasswordNotification` (pre-existing, queued, branded)
  retained; salutation fixed to "The Ofijan Team".
- After a successful reset all Sanctum tokens are revoked (existing behavior,
  now test-locked).

## 5. Telegram authentication

- `App\Services\Auth\TelegramVerificationService`: Telegram's official
  algorithm — `HMAC-SHA256(key=SHA256(bot_token))` over the sorted
  `data_check_string`, `hash_equals` comparison, freshness window
  (`TELEGRAM_AUTH_MAX_AGE_SECONDS`, default 24 h) with future-date rejection,
  strict ID-shape validation (fractional `'12.5'` IDs rejected).
- Identity lives in `telegram_accounts` (unique per Telegram user); the
  pre-existing `users.telegram_*` columns remain notification metadata only.
- No auto-merge on email/name/username (spec #14); unknown identities must
  explicitly register or link. Privileged roles can never hold a Telegram
  session.

## 6. Frontend changes (`ofijan-new-front`)

| Area | Change |
|---|---|
| Login | "Continue with Telegram" (official widget, one shared component); unknown identity → guidance to link, not auto-register; honors `?redirect=`. |
| Registration | Post-registration panel: "Account created! We've sent a verification link to {email}" with resend + 60 s cooldown and "Continue" — the student is **not** navigated away before seeing it. |
| Forgot password | Fixed a **live 404**: the page posted to a non-existent `/api/auth/forgot-password` proxy. Proxy now exists (with per-IP rate limiting); generic success copy. |
| Reset password | **New `/reset-password` page** (the emailed link's destination) + `/api/auth/reset-password` proxy: token/email from query, password + confirmation, success → redirect to login. |
| Verification | `/verify-email` landing page (success / already-verified / expired / invalid); `EmailVerificationBanner` in the app shell with resend + cooldown; no polling. |
| Profile | `TelegramLinkCard` (connect via widget / disconnect, conflict-safe). |
| Auth state | `AuthContext.normalizeUser` carries `email_verified` + `telegram`; single source of truth; no duplicate `/user`/`/profile` requests introduced. |

## 7. CMS changes (`ofijan-cms`)

- `User` type: optional `email_verified`, `telegram_linked`, `telegram_username`.
- Admin users table: **Email** (Verified/Unverified badge) and **Telegram**
  (linked badge / "Not linked") columns, `lg:`-up, inside the existing
  horizontal-scroll wrapper; graceful "—" for older backend payloads; skeleton
  row extended.
- Read-only display only — no secrets, no tokens, no bot hash, admin
  authorization unchanged (spec #25).

## 8. Security

- Telegram payloads verified server-side before any identity decision; widget
  data never trusted client-side.
- Webhook secret: fail-closed + `hash_equals` (F-1); Google mobile login now
  verifies real Google ID tokens (F-2); no client-writable `telegram_chat_id`
  anywhere (F-3 — including the root `updateProfile` `$request->only()` path
  and the V1 admin `UserController` store/update paths found in the final
  sweep); password-reset enumeration eliminated (F-4).
- Bot token, SMTP credentials and secrets live only in `.env` (gitignored);
  `.env.example` documents every new key name.
- Rate limits: login 5/min, register 3/min, forgot 3/min (+ 60 s broker
  throttle), reset 5/min, telegram login/link 5/min, verification-resend
  3/hour/user, plus per-IP caps on the two new frontend proxies.

## 9. Testing

- `tests/Unit/Services/Auth/TelegramVerificationServiceTest.php` — 14 tests /
  39 assertions: tampering, wrong token, expired/future payloads, malformed
  IDs, type coercion. **Passing.**
- `tests/Feature/Auth/AuthFlowsTest.php` — 28 feature tests: registration
  (unverified account + verification email sent, duplicate/invalid email,
  weak password), verification (valid/tampered/expired/reuse, idempotency),
  resend (rate limit, auth required), forgot/reset (generic unknown-email
  response, valid/invalid/reused token, password actually changes, sessions
  revoked, reset ≠ verification), Telegram (tamper/expiry/missing-field
  rejection, no auto-registration, linked login, privileged-role block, link
  auth + gate + ownership conflict, unlink rules).
- **Environment caveat (pre-existing, documented):** `phpunit.xml` pins
  `DB_CONNECTION=sqlite`, but 19 committed migrations use MySQL-only
  `ALTER TABLE … MODIFY` SQL, so *any* full-suite run — including the
  repo's pre-existing feature tests — fails on migration with local MySQL
  down (`2026_06_05_10_000003` being the first hit). The feature tests are
  written to the repo's own conventions (`RefreshDatabase`, factory-based,
  `Notification::fake`) and will run under MySQL-backed CI/staging without
  modification. Frontend: `tsc` clean, 47/47 tests, production build green
  (72 pages). CMS: `tsc` clean, 140/143 tests.

## 10. Deployment

1. **Backend**: `php artisan migrate` (the two additive migrations); set
   `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (+ hit
   `GET /api/telegram/set-webhook?secret=…` once), `APP_FRONTEND_URL`,
   SMTP (`MAIL_*`); ensure the queue worker runs (`QUEUE_CONNECTION=redis`) —
   both auth emails are queued; `config:clear`.
2. **Frontend**: set `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` (button stays hidden
   without it); no other config changes.
3. **CMS**: no changes — it consumes the existing admin users endpoints.
4. **Bot**: create via @BotFather, put the token in the backend `.env` only,
   wire the Login Widget domain to the frontend origin.

## 11. Environment variables (names only — no secrets committed)

Backend: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`/`TELEGRAM_BOT_NAME`,
`TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_AUTH_MAX_AGE_SECONDS` (optional),
`APP_FRONTEND_URL`, `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`,
`MAIL_PASSWORD`, `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`,
`QUEUE_CONNECTION`.

Frontend: `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`.

## 12. Rollback considerations

- Both migrations are reversible (`down()` drops the added table/column without
  touching user data); `email_verified_at` backfill only *fills* a new column.
- Feature flags by omission: unsetting `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`
  hides all Telegram UI; the Telegram routes can be commented out of
  `routes/api/v1/auth.php` without affecting email/password auth.
- Email-verification dispatch is non-blocking by design — reverting the three
  `notify()` call sites restores the prior registration behavior.
- The verification-gate and unlink-rule responses are 403/422 JSON — no schema
  or data coupling, safe to relax independently.
- The only existing-behavior changes are: reset email URL host (frontend vs
  backend) and the removal of client-writable `telegram_chat_id` — both are
  strict security improvements with no in-repo callers depending on the old
  behavior (verified by sweep).
