# Customer Order Support, Invoices, and Transactional Email

Implemented on 2026-09-21 for the three selected customer backlog items.

## Order cancellation and support

Customer actions live in `app/orders/actions.ts` and are rendered by `app/orders/OrderActions.tsx` on the authenticated order detail page.

- Ownership is checked from the signed-in session email and the order's customer relation. A customer cannot submit an action for another customer's order.
- Direct cancellation is allowed only while an order is `PAID` or `PROCESSING`, which is the pre-dispatch policy boundary.
- Cancellation restores every order item to canonical `Product` stock inside one Prisma transaction, records `InventoryAdjustment` rows with source `CANCELLATION`, changes the order to `CANCELLED`, and writes `CUSTOMER_ORDER_CANCELLED` to `AuditLog`.
- Shipped, completed, refunded, disputed, or already cancelled orders cannot be directly cancelled. Customers can submit a 10-1,000 character support request for active orders; it is recorded as `CUSTOMER_SUPPORT_REQUESTED` in `AuditLog` with the submitted reason.
- Admin cancellation remains available through the existing admin action and follows the same pre-dispatch and stock-restoration policy.

## Order-owned invoices

`app/api/orders/[id]/invoice/route.ts` is an authenticated, ownership-checked print endpoint. It reads the immutable `Order`, `OrderItem`, customer, amount, currency, status, and delivery-address snapshot from Prisma. It never reads the mutable cart cookie or cart pricing. The order detail page opens this HTML invoice in a new tab and invokes the browser print dialog.

The invoice escapes customer and address text before placing it in HTML. The endpoint returns `404` for an order outside the signed-in customer's account.

## Transactional email events

`lib/email.ts` now provides typed order email data and a shared `sendTransactionalEmail` wrapper. SMTP failures are logged without rolling back a completed order or status mutation; payment and inventory correctness remain authoritative.

| Event | Trigger |
| --- | --- |
| Verification | Signup and the existing admin verification resend action |
| Order confirmation | First successful order finalization from the checkout intent; callback/webhook retries are idempotent and do not resend |
| Shipment | Admin changes an order to `SHIPPED` |
| Delivery | Admin changes an order to `COMPLETED` |
| Cancellation | Customer or admin cancellation completes |
| Payment failure | Signed Paystack `charge.failed` webhook marks a pending checkout intent as `FAILED` |

All order event emails use the server-owned order or checkout-intent values for reference, amount, currency, status, recipient, and customer identity.

## Validation

The implementation was checked with:

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`

SMTP variables remain required for delivery: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and optionally `EMAIL_FROM`/`SMTP_SECURE`. Email delivery is intentionally best-effort in request paths; operational logs identify failed event types.
