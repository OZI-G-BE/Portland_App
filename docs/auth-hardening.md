# Authentication and authorization hardening

Implemented on 2026-09-17.

## Scope

The authentication backlog is now covered by shared server utilities and database-backed state:

- Login, signup, verification resend, and password-reset requests are rate limited.
- Login limits are applied both by source address and normalized account email, which limits password guessing against one account even when the source address changes.
- Admin, account, order, and payment code uses shared authorization helpers.
- Browser mutation routes reject a mismatched `Origin` or `Referer` origin.
- Signup and password changes require a 12-character password containing lowercase, uppercase, and numeric characters, plus confirmation.
- Password reset tokens and verification tokens are random, single-use capabilities stored only as SHA-256 hashes.
- Users can request a fresh verification link, request a password reset, confirm a reset, or change a password while signed in.
- Admin creation requires explicit `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables.
- `Customer.userId` is an optional unique foreign key to `User`; new checkout intents also store `userId`.

## Shared code

- `lib/auth.ts` contains session verification, page guards (`requireUser`, `requireAdmin`), API session access, password hashing, and one-time token helpers.
- `lib/rate-limit.ts` stores counters in the `RateLimit` table. The key includes the operation and either source address or account identity.
- `lib/security.ts` provides the origin check used by JSON and redirect mutation routes.
- `lib/validation.ts` owns the password policy so signup, reset, change, and admin setup cannot drift apart.

## Endpoints and user flows

| Flow | Endpoint or page | Protection |
| --- | --- | --- |
| Login | `POST /api/login` | Same-origin check, IP and account limits |
| Signup | `POST /api/signup` | Same-origin check, IP limit, password policy and confirmation |
| Initial verification | `GET /api/verify-email?token=...` | Hashed, expiring, single-use token |
| Resend verification | `POST /api/verification/resend`, `/verify-email` | Same-origin check and IP limit; generic response prevents account enumeration |
| Address onboarding | `POST /api/onboarding/address` | Same-origin check, expiring hashed signup token, resend limit |
| Password reset request | `POST /api/password-reset/request`, `/forgot-password` | Same-origin check, IP limit, generic response |
| Password reset confirmation | `POST /api/password-reset/confirm`, `/reset-password` | Same-origin check, hashed expiring single-use token and policy |
| Password change | `POST /api/account/password` | Same-origin check, authenticated user and current-password verification |
| Addresses | `GET/POST /api/account/addresses` | Session ownership; POST also checks origin |
| Checkout initialization | `POST /api/paystack/initialize` | Authenticated user and origin check; server-owned intent |
| Payment status | `GET /api/paystack/status` | Authenticated owner or admin |
| Logout/cart clear | `POST /api/logout`, `POST /api/cart/clear` | Same-origin check |
| Admin order status | Server action and `/admin` page | `requireAdmin` in both the page and action |
| Customer orders | `/orders` | `requireUser`; orders are loaded from the session identity |

Paystack webhooks remain exempt from the browser origin check because they are server-to-server. Their HMAC signature remains mandatory. The email verification GET is also intentionally exempt because it is a one-time link navigation, not a state-changing browser form.

## Migration and deployment

Apply the migration in a controlled deployment:

```bash
npx prisma migrate deploy
npx prisma generate
```

If an existing database reports `42703` for `Order.deliveryAddress`, do not run
`prisma migrate reset`. The forward-only migration
`20260917123000_repair_order_delivery_address` adds the missing column without
deleting data. Apply it with `npx prisma migrate deploy`.

The migration:

1. Adds nullable `Customer.userId` and `CheckoutIntent.userId` fields.
2. Backfills both fields by case-insensitive email matching.
3. Adds foreign keys and the unique customer-user index.
4. Creates `PasswordResetToken` and `RateLimit` tables.

The fields are nullable for compatibility with existing customers and checkout intents. New checkout initialization writes `CheckoutIntent.userId`; order finalization first uses the linked customer and falls back to the legacy email key for old intents.

Required setup variables now include:

```text
AUTH_SECRET=<at least 32 random characters>
ADMIN_EMAIL=<admin login email>
ADMIN_PASSWORD=<12+ characters with lowercase, uppercase, and a number>
```

To create the first administrator, load those variables in the environment and run the existing `prisma/create-admin-user.ts` script through the repository's TypeScript runner. The script no longer contains a usable default credential.

## Operational notes

- Rate-limit rows are persisted in PostgreSQL, so limits survive function restarts and work across application instances. Expired rows are reset on the next request; a periodic cleanup job may delete old rows if the table grows significantly.
- The rate-limit update is intentionally simple and should be load-tested against the production database. For very high traffic, move this hot path to a managed Redis limiter with atomic increments.
- The origin check rejects a supplied foreign `Origin` or `Referer`. Requests with neither header remain accepted for non-browser clients and server-to-server integrations; authentication and authorization still apply.
- Reset and resend responses are intentionally generic. This prevents the endpoint from revealing whether an email address has an account.
- Existing verification links generated before this change are invalid because verification tokens are now stored hashed. Users with an old link should use the resend page once.
- Password changes do not automatically revoke existing self-contained sessions. Session revocation/rotation remains a separate item; a future implementation should add a user session version or server-side session table and invalidate it after password changes.

## Verification performed

The implementation was checked with:

```bash
npm exec prisma generate
npm run lint
npm exec tsc -- --noEmit
```

A full production build and live migration should still be run in the deployment environment with `DATABASE_URL`, SMTP settings, and `AUTH_SECRET` configured. No automated integration suite exists yet, so signup, resend, reset, password change, authorization, and rate-limit behavior remain candidates for the launch test plan.
