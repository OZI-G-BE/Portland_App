# Cart and Checkout Consolidation

## Scope

This change closes the five checkout/cart backlog items in `ToDo.md`:

- `/cart` is the single checkout experience. `/cart/checkout` remains as a compatibility URL and redirects to `/cart`.
- Checkout uses the authenticated user, saved-address selector, Prisma pricing, stock validation, and the existing zero-total order path.
- Cart lines support server-validated quantity changes and removal with pending feedback.
- Cart cookies are bounded and malformed, oversized, duplicate, unavailable, and over-stock entries are handled explicitly.
- New cart cookies contain product IDs and quantities only. Names, images, prices, and stock are resolved from Prisma.

## Design

`lib/cart.ts` is the cart boundary:

1. `parseCartCookie` validates the untrusted cookie shape, limits it to 50 distinct items, limits each quantity to 999, and rejects cookies larger than 3,500 UTF-8 bytes.
2. `resolveCart` loads the referenced `Product` rows and creates canonical display/payment items from database values.
3. `serializeCart` writes only `{ productId, quantity }` records and enforces the cookie size limit.

The checkout initializer uses this same resolver as the cart page. It requires a signed-in user, checks that the selected address belongs to that user, rejects malformed/unavailable/over-stock carts, calculates the total from database prices, and stores the canonical snapshot in `CheckoutIntent`. The zero-total branch still calls `recordConfirmedOrder`, so free orders follow the same idempotent fulfillment path.

The old cookie format is accepted once for migration. Its price, name, image, and model fields are ignored. The server rebuilds the item from Prisma, and payment initialization rewrites the cookie in the new minimal format. A malformed or oversized cookie is not silently trusted or partially charged; the cart shows a recovery message and payment returns a client-safe validation error.

## Mutation behavior

`addToCart`, `updateCartQuantity`, and `removeFromCart` are server actions. They validate IDs and quantities, verify product existence, enforce current stock, enforce the item-count and cookie-size limits, and revalidate `/cart` and `/cart/checkout`. The cart line controls disable themselves while an action is pending and expose action failures in an alert region.

The cookie is an untrusted shopping-session transport only. It is not an inventory reservation and it is never an authority for price, product name, image, or stock. Final stock deduction remains inside the order transaction.

## Safe rollout and operations

- Existing carts using the old format continue to render with current Prisma data.
- A payment attempt migrates a valid legacy cart before creating the checkout intent.
- Products deleted from the catalog are omitted from the rendered cart and cannot be paid for.
- Quantities above current stock remain visible so the customer can reduce them; payment is blocked until the cart is valid.
- An empty, malformed, or unavailable cart has a clear recovery state and a link back to shopping.
- No database migration is required because the change uses the existing `Product`, `CheckoutIntent`, and order models.
- The legacy `PaymentButton` component was removed because it allowed checkout without the address and did not share the primary cart behavior.

## Verification performed

The following checks were run after implementation:

```text
npx tsc --noEmit
```

The TypeScript check passes. Run the repository lint and production build before deployment:

```text
npm run lint
npm run build
```

Recommended manual checks are: add two products, change and remove quantities, use an old price-bearing cookie, submit an invalid/oversized cookie, reduce an over-stock quantity, verify a signed-out cart is prompted to log in, and complete both a positive-total and zero-total checkout.

## Known boundary

Cart mutations are intentionally pending rather than speculative: the displayed server-rendered cart changes after the server action revalidation succeeds. This avoids showing a quantity or removal that the server rejected because of stock, malformed state, or cookie limits.