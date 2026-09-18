# Admin operations hardening and safe backlog execution

## Overview

This document records the safe remediation work performed for the unchecked admin operations backlog items focused on order management, sales metrics, and dashboard safety. The goal was to fix the underlying data issue without creating a larger reporting bug or unsafe mutation path.

## Root cause

The admin dashboard was calculating important operational metrics from a limited recent slice of data instead of the full order set. In practice:

- the order table fetched only 12 rows,
- the active-order metric counted only those 12 rows,
- the sales total aggregated all orders without a status filter, so cancelled/refunded states could artificially inflate revenue,
- status updates were accepted without a shared action-state contract or explicit user feedback.

This meant the admin dashboard could confidently display the wrong operational picture even when the database contained correct information.

## Safe technical approach

### 1. Query the authoritative data set

The dashboard now builds its order filter from request parameters and then runs the actual count and page query against the full matching table. This avoids the previous bug where the count and metric were derived from a short recent list.

Key decisions:

- search by order reference, customer name/email, and delivery address,
- filter by exact status,
- filter by date range,
- paginate server-side with skip/take,
- use a dedicated count query so pagination is consistent with the visible result set.

### 2. Define business-safe status buckets

The admin dashboard uses explicit revenue and active order sets rather than hardcoded exclusions in the UI layer.

- revenue statuses: PAID, PROCESSING, SHIPPED, COMPLETED
- active statuses: PAID, PROCESSING, SHIPPED

This separates operational meaning from display labels and reduces the chance of accidental business logic drift.

### 3. Keep mutation behavior safe and auditable

The server action for status updates now:

- refuses invalid statuses before writing,
- updates the order and records an audit row in one transaction,
- revalidates admin access on the server,
- returns a structured success/error state that can be displayed inline,
- invalidates the admin and customer order views so the UI refreshes consistently.

### 4. Make the dashboard resilient

The page now explicitly handles the zero-result case without misreporting totals or assuming a page exists. It supports search, status filters, and date filters while keeping the list and metrics aligned.

## Files updated

- app/admin/actions.ts
- app/admin/page.tsx
- app/admin/OrderStatusForm.tsx

## Process used

1. Audit the admin dashboard and identify data boundaries.
2. Trace how the order list, metrics, and status update flow interact.
3. Replace UI-side filtering with server-side Prisma queries.
4. Move status logic into a single shared source of truth.
5. Add inline action feedback for failed or successful updates.
6. Validate the result with the production build and lint command.

## Risks and controls

- Data drift from filtering on the UI layer was avoided by pushing query logic into Prisma.
- Revenue rules were made explicit and centralized instead of being implied by a hardcoded blacklist.
- Order status mutations are now guarded by both server-side validation and audit logging.
- The user-facing message is not a generic success alert; it is a precise inline state produced from the server action.

## Verification

The implementation was validated with the project checks in the repository:

- npm run lint
- npm run build

These commands confirm the app still compiles and the admin flow remains valid under the current production configuration.

## Notes for further backlog work

This patch resolves the most dangerous correctness issue in the admin operations section: the dashboard was reporting the wrong orders and totals. The remaining backlog items in the same cluster (detail views, refund workflows, audit history pages, and richer admin task flows) should be implemented as separate, testable slices so each user action is easy to verify and rollback safely.

## Follow-up slices completed

The next two safe admin slices were completed after the original dashboard hardening:

- `app/admin/orders/[id]/page.tsx` now provides an admin-only order detail view with item lines, payment reference and total, historical delivery address, customer contact, status control, and a chronological audit/timeline view.
- `app/admin/loading.tsx` provides a route-level loading state for the admin dashboard.
- `app/admin/error.tsx` provides a retryable route-level error state and keeps the operational surface from showing a misleading partial dashboard.

The dashboard's empty order result state is handled in `app/admin/page.tsx`. It now shows the server render timestamp and tells operators to refresh before acting on a long-open dashboard. This is an explicit freshness state for the dynamic route; it does not claim that a previously rendered browser tab is live-updating.

The detail page performs its order lookup only after `requireAdmin()`, validates the route ID, returns `notFound()` for invalid or missing records, and reads audit entries by the order's entity identity. It does not expose payment credentials.

## Administrative actions

The dashboard now exposes a guarded operations panel in `app/admin/AdminOperations.tsx` backed by server actions in `app/admin/actions.ts`:

- **Cancellation** is allowed only for `PAID` and `PROCESSING` orders before dispatch. It restores every order item quantity in the canonical `Product` row, writes an `InventoryAdjustment` with source `CANCELLATION`, changes the order to `CANCELLED`, and records `ORDER_CANCELLED` in the audit log in one transaction. Repeated cancellation is rejected, so stock cannot be restored twice.
- **Refund** sends a full-amount refund request to Paystack using the order reference and the configured major-to-minor money conversion. The local order is not marked `REFUNDED` merely because the request was accepted; the signed `refund.processed` webhook performs that state transition. The request is recorded as `REFUND_REQUESTED`.
- **Stock adjustment** remains an admin-only transactional action and records both before/after stock values, reason, actor, and source.
- **Customer lookup** searches name, email, and phone and returns only a compact operational summary. It is available only after `requireAdmin()`.
- **Verification resend** generates a fresh 24-hour token, rate-limits resends to three per customer per hour, records the admin actor, and requires `APP_URL` or `NEXT_PUBLIC_APP_URL` for the link origin. Already verified accounts are rejected.

Cancellation is deliberately not available through the generic status selector because that path cannot restore inventory. Refunds are also not exposed as a local status edit because provider confirmation must remain authoritative.

## Verification

The admin slice was validated with:

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
