# Portland ERP Completion Backlog

This backlog is based on a code audit of the current Next.js, Prisma, authentication, catalog, checkout, Paystack, and admin implementations.

Priority levels:

- **P0**: security, payment correctness, data loss, or deployment blocker
- **P1**: required for a reliable production release
- **P2**: important product capability or UX improvement
- **P3**: polish, maintainability, and optimization

## Current Verification

- [x] `npm run build` passes, including `prisma generate` and the Next.js production build.
- [x] `npm run lint` passes with no errors after fixing the back-button effect, invoice typing, unused imports, and image warnings.
- [ ] Add automated tests. There are currently no meaningful unit, integration, end-to-end, or payment-flow tests.

## P0: Release Blockers

### Payment and order integrity

- [x] Rebuild checkout pricing from the database in `app/api/paystack/initialize/route.ts`. The server now ignores cookie prices and names.
- [x] Validate product existence, current stock, quantities, and price server-side before initializing Paystack.
- [x] Create a server-side checkout intent before redirecting to Paystack. The intent stores the user, cart snapshot, address, amount, currency, and status.
- [x] On callback and webhook, finalize from the stored intent and reject provider amount/currency mismatches.
- [x] Make webhook processing the authoritative fulfillment path. Keep the callback for customer navigation, but do not rely on a browser GET to create orders.
- [x] Ensure callback, webhook, and zero-value checkout all use one idempotent order-finalization service.
- [x] Store the delivery address on `Order` as a historical snapshot.
- [x] Define one money-unit contract. Database amounts are major-unit integers, provider amounts are minor-unit integers, conversion is centralized, and confirmed legacy rows can be repaired with the guarded utility documented in `docs/payment-integrity.md`.
- [x] Decide whether `Order.amount` and `OrderItem.unitPrice` are naira integers or minor units, document it, and enforce it consistently in schema, UI, payment, webhook, and reports.
- [x] Protect `/api/paystack/status` by checking that the reference belongs to the authenticated user or an admin.
- [x] Add payment timeout, retry, abandoned, refunded, and chargeback states. The completion page and status endpoint mark stuck `CheckoutIntent`s `FAILED`/`ABANDONED` instead of leaving them `PENDING` forever, the webhook now handles `charge.failed`, `refund.processed`, and `charge.dispute.create`, and `Order.status` supports `REFUNDED`/`CHARGEBACK` in the admin and customer UI.

### Authentication and authorization

- [x] Remove the usable fallback `DEFAULT_SECRET` in `lib/auth.ts`; sessions now require a 32-character `AUTH_SECRET`.
- [x] Add a 24-hour session expiry claim. Server-side revocation and rotation remain to be implemented.
- [x] Add login rate limiting, signup rate limiting, verification-email rate limiting, and brute-force protection. See [`docs/auth-hardening.md`](docs/auth-hardening.md).
- [x] Add consistent authorization checks to every account, order, payment, and admin endpoint. Use shared `requireAdmin`/`requireUser` helpers rather than repeating partial checks.
- [x] Add CSRF protection or a strict origin check for state-changing routes and forms, especially payment initialization, address mutation, logout, and admin actions.
- [x] Replace the hardcoded development admin password in `prisma/create-admin-user.ts` with environment-provided credentials.
- [x] Add password confirmation, stronger password policy, password reset, and password-change flows.
- [x] Add verification-email resend and expired-token recovery. Users can request a fresh 24-hour token from `/verify-email`.
- [x] Link `User` and `Customer` with a foreign key instead of matching new records by email. Existing rows are backfilled by email during migration; new checkout intents retain the user ID.

### Secrets and deployment

- [x] Rotate any Paystack, SMTP, or Google app-password credentials that have been exposed during development or chat.
- [x] Add production environment validation for `DATABASE_URL`, `AUTH_SECRET`, Paystack keys, and SMTP settings with clear startup errors.
- [x] Confirm Vercel has all required production variables, not only local `.env.local` values.
- [x] Run `prisma migrate deploy` during deployment or as a controlled release step; never rely on local schema state.
- [x] Add a production-safe database connection strategy and verify Prisma connection pooling under serverless concurrency.
- [x] Document Paystack webhook, callback, allowed domains, live/test keys, and deployment URLs in [`docs/paystack-release-runbook.md`](docs/paystack-release-runbook.md).

## P1: Production Reliability

### Catalog and inventory

- [x] Replace the legacy encoded filter parsing in `app/products/[id]/page.tsx` with a structured query/filter format. Filter type is now the route segment and the filter name is a validated query parameter; see [`docs/catalog-filter-migration.md`](docs/catalog-filter-migration.md).
- [x] Move pagination into Prisma queries with `skip`/`take` and a count query. `fetchProducts` now pages and counts in the database.
- [x] Handle empty results and `totalPages === 0` explicitly. The catalog page shows an empty-state message and clamps to at least one page.
- [x] Validate route IDs and return `notFound()` for invalid product IDs and filters.
- [x] Enforce stock limits in `addToCart`. Quantities above `current_stock` are rejected server-side; checkout already re-validates stock.
- [x] Add atomic reservation or final stock validation for concurrent checkouts. Final order fulfillment conditionally decrements stock inside the order transaction.
- [x] Prevent duplicate addresses when onboarding and checkout save addresses. Address appends now use atomic duplicate checks.
- [x] Replace the mock product object and hardcoded values in `app/products/productView/clientSide.tsx` with the actual product model data.
- [x] Remove legacy `Jaquar_Items` and `Alca_Plast_Items` access or formally document and isolate them if migration compatibility is still required. Legacy tables remain preserved but are isolated and documented.
- [x] Add inventory adjustment history, supplier/import validation, stock reconciliation, and audit logs for admin changes. See [`docs/inventory-and-catalog-hardening.md`](docs/inventory-and-catalog-hardening.md).

### Checkout and cart

- [x] Consolidate the old `/cart/checkout` flow with the primary `/cart` checkout flow, or clearly redirect one to the other. `/cart/checkout` now redirects to `/cart`, which owns the shared payment and address flow.
- [x] Make the checkout page use the same authentication, address selector, server pricing, and zero-total logic as the cart page.
- [x] Add remove-item and quantity update controls with server-side validation and pending UI.
- [x] Handle expired, malformed, oversized, and unavailable cart cookies safely. Cart state now has maximum item and cookie-size limits.
- [x] Avoid storing authoritative price data in the cookie. New cookies store product IDs and quantities only; Prisma supplies names, prices, images, and stock.
- [x] Add clear delivery fee, tax, discount, and total rules. The cart now shows "Free" delivery instead of the misleading "Calculated at checkout", matching the total that already excludes any delivery charge.
- [x] Preserve selected checkout address and checkout intent across payment redirects. `recordConfirmedOrder` always finalizes from the server-side `CheckoutIntent` (address, amount, currency, cart) rather than the redirect URL or provider metadata.
- [x] Add a clear payment recovery screen for browser closure, pending verification, duplicate submission, and webhook delays. The complete page now distinguishes "still processing" from "failed"/"not completed" and offers a "Check again" link that re-verifies the same reference.
- [x] Replace browser `alert()` calls in product/cart UI with accessible inline toasts or status regions. The product add-to-cart flow now uses an `aria-live` status region instead of `alert()`.

### Admin operations

- [x] Add server-side pagination, filtering, search, and date/status filters to the admin order table. It no longer relies on a fixed 12-row dataset.
- [x] Fix the active-order metric to query all relevant orders instead of calculating only from the latest 12 and relying on hardcoded status exclusions.
- [x] Exclude cancelled/refunded orders from sales totals and define the revenue-bearing status set clearly in the dashboard logic.
- [x] Add order detail pages with item lines, payment reference, selected delivery address, customer contact, timeline, and audit history.
- [x] Add admin actions for refunds, cancellations, stock adjustments, customer lookup, and resend verification where appropriate. See [`docs/admin-operations-hardening.md`](docs/admin-operations-hardening.md).
- [x] Add confirmation dialogs and pending/error/success feedback for status updates.
- [x] Add admin audit logs for order status and inventory changes.
- [x] Add dashboard loading, empty, error, and stale-data states. The dashboard now shows its server refresh timestamp and advises refreshing before acting on a long-open tab.

## P2: Missing Customer Features

- [x] Add a customer account/profile page for name, phone, saved addresses, email status, and password changes.
- [x] Add address labels/default address selection instead of an unstructured string array. Consider an `Address` model with label, recipient name, phone, line fields, city, state, postal code, country, and `isDefault`.
- [x] Add the selected delivery address and order status timeline to customer order details.
- [x] Add order search/reference lookup only if it is authenticated and ownership-checked.
- [x] Add order cancellation/request-support flow with policy enforcement. Customer cancellation is limited to pre-dispatch orders; later issues create an ownership-checked support audit request. See [`docs/customer-order-support-invoices-email.md`](docs/customer-order-support-invoices-email.md).
- [x] Add receipts/invoice download or print using typed data and the order record, not the mutable cart. Authenticated customers can print an order-owned invoice from the order detail page.
- [x] Add transactional emails for verification, order confirmation, shipment, delivery, cancellation, and payment failure. See [`docs/customer-order-support-invoices-email.md`](docs/customer-order-support-invoices-email.md).
- [x] Add resend verification UI and a clear pending-verification page.
- [x] Add product search, sorting, price/availability filters, and category/manufacturer counts. See [`docs/catalog-discovery-and-product-detail.md`](docs/catalog-discovery-and-product-detail.md).
- [x] Add product image gallery, zoom, alt text, stock messaging, related products, and a clear unavailable state. Products currently store one image URL; the gallery supports that image and can expand when the schema stores multiple images. See [`docs/catalog-discovery-and-product-detail.md`](docs/catalog-discovery-and-product-detail.md).
- [x] Add wishlist or saved products if appropriate for the target customer workflow. See [`docs/wishlist-and-company-pages.md`](docs/wishlist-and-company-pages.md).
- [x] Add a real About and Contact page; replace placeholder `href="#"` links. See [`docs/wishlist-and-company-pages.md`](docs/wishlist-and-company-pages.md).
- [ ] Add FAQ, installation, warranty, privacy, and terms pages or remove those footer links until available.

## P2: UX and Accessibility

- [x] Replace nested `Link` + `button` patterns with one semantic interactive element.
- [x] Fix the invalid SVG namespace in `components/BackBtn/page.tsx` (`http://w3.org` should be the correct SVG namespace) and prefer an icon library or accessible text.
- [x] Make the header responsive on mobile. The current navigation can overflow and the products dropdown is difficult to operate on touch screens.
- [x] Add keyboard support and accessible labels/focus states to dropdowns, pagination, cart controls, status selectors, and payment/address forms.
- [x] Add `aria-live` status regions for add-to-cart, payment, login, signup, verification, and admin mutations.
- [x] Add route-level `loading.tsx`, `error.tsx`, and not-found states for product, cart, orders, admin, and payment flows.
- [x] Standardize typography, spacing, border radii, color tokens, and button variants across pages. Current pages mix slate, gray, indigo, cyan, and hardcoded one-off styles.
- [x] Replace the global Arial body font with the configured Geist variable or deliberately selected brand typography.
- [x] Use `next/image` in cart and checkout with explicit dimensions and external-image support.
- [ ] Add responsive testing at mobile, tablet, desktop, and wide desktop sizes, including long product names, long addresses, empty states, and error messages.
- [x] Improve contrast and avoid text colors that become low-contrast across dark/light surfaces.
- [ ] Add a real cart count and meaningful empty-cart navigation in the floating cart control.
- [x] Add user-facing confirmation before clearing a cart.

## P3: Code Quality and Performance

- [x] Fix lint errors in `components/BackBtn/page.tsx` and `components/printInvoice/page.tsx`.
- [x] Replace `any` in `components/printInvoice/page.tsx` with the shared `CartItem` type.
- [x] Remove unused imports, state, props, and variables reported by ESLint.
- [x] Remove production `console.log` calls from product and component files; use structured server logging for operational errors.
- [x] Remove or isolate `app/products/testPage/page.tsx` before production.
- [ ] Remove unused duplicate `PaymentButton`/legacy checkout code after consolidating routes.
- [ ] Extract shared money, date, status, validation, and UI primitives instead of repeating inline implementations.
- [x] Add typed request schemas with Zod or an equivalent validator for all API inputs.
- [x] Add centralized error handling and safe user-facing error messages. Avoid returning raw provider/database errors in production.
- [x] Add database indexes for order status/date, customer email, order customer ID, product stock, and payment reference access patterns.
- [x] Avoid loading manufacturers/categories on every header render if a cache/tag strategy is appropriate.
- [x] Add request timeouts and retry policy around Paystack and SMTP calls.
- [x] Add observability: structured logs, request IDs, payment references, webhook delivery logs, and alerting for failed order finalization.
- [x] Add dependency update and vulnerability review. Current npm audit reported high/critical vulnerabilities during package installation.

## Test Plan Before Launch

- [ ] Signup with valid details, invalid details, duplicate email, expired token, resend token, and SMTP failure.
- [ ] Login as admin, verified customer, unverified customer, wrong password, and rate-limited account.
- [ ] Browse empty, populated, malformed, and paginated product filters.
- [ ] Add, update, remove, clear, and tamper with cart contents.
- [ ] Checkout with positive total, zero total, insufficient stock, changed price, invalid address, duplicate click, and abandoned payment.
- [ ] Verify Paystack success, decline, pending, duplicate callback, duplicate webhook, invalid signature, wrong amount, and wrong currency.
- [ ] Verify admin/customer authorization for every route and order reference.
- [ ] Update an order status as admin and confirm the customer tracking view updates.
- [ ] Test mobile keyboard navigation, screen-reader labels, focus order, contrast, long text, and responsive overflow.
- [ ] Run build, lint, migration deploy, and a production-like smoke test with Vercel environment variables.

## Definition Of Done

- [ ] No P0 items remain.
- [ ] `npm run lint` passes with no errors.
- [ ] `npm run build` passes from a clean checkout with `prisma generate`.
- [ ] Database migrations apply successfully to a fresh and existing database.
- [ ] Payment fulfillment is idempotent, server-priced, auditable, and tested.
- [ ] Every customer and admin workflow has loading, success, empty, error, and authorization states.
- [ ] Production secrets are rotated and stored only in Vercel environment variables.
- [ ] A monitored production smoke test passes for signup, verification, checkout, webhook, order tracking, and admin operations.
