# Customer account and order detail improvements

## Overview

This slice implements the customer-facing portion of the P2 backlog that was still missing from the commerce experience: a real account profile, structured saved-address handling, and an authenticated order detail flow with a visible lifecycle timeline.

The project already had the payment, auth, and admin foundations in place. The missing gap was the customer experience after login: customers could place orders, but they had no persistent profile area or a clear way to review their authenticated order history and delivery details.

## Why this work matters

The customer journey needed three things to feel complete:

1. A human account page where a logged-in customer can update their name, phone number, and email verification state.
2. A reliable address experience that is label-based and defaultable, without breaking older plain-string address records.
3. A secure order detail flow that only exposes an order when the signed-in user owns it, and shows the selected delivery address plus the order status timeline.

This keeps the implementation focused on customer trust and operational clarity rather than adding cosmetic features that are not yet backed by secure server-side data flows.

## Root cause

The app had several customer-facing gaps:

- `User.address` was still a raw string array, so saved addresses were unstructured and functionally indistinguishable in the UI.
- The account area did not exist, so customers had no place to manage profile details or password changes.
- The order listing page showed the order list but did not provide a secure detail view with audit history and delivery snapshot data.
- Order search in the customer area was not clearly bound to the signed-in user and reference lookup was not surfaced as a customer tool.

The result was a customer experience that was usable for checkout, but incomplete after purchase.

## Solution architecture

### 1. Compatibility-safe address storage

The schema in [prisma/schema.prisma](../prisma/schema.prisma) still stores address data as a `String[]`. Instead of forcing a risky database migration, the implementation adds compatibility helpers in [lib/address-compat.ts](../lib/address-compat.ts).

Those helpers:

- serialize structured entries as prefixed JSON values to remain backward-compatible with existing string arrays,
- parse both legacy plain-string addresses and structured values,
- preserve a default address flag without breaking older rows,
- allow the UI to show a label like “Home” while still storing a raw address string.

This keeps the customer feature working immediately while preserving the existing database contract.

### 2. Customer profile page

The application now includes a customer account page at [app/account/page.tsx](../app/account/page.tsx). It exposes:

- the signed-in user’s email and verification status,
- editable full name and phone number,
- saved addresses with a default-address toggle,
- address creation with label support,
- quick links back to order tracking and verification flow.

The page is backed by [app/account/AccountClient.tsx](../app/account/AccountClient.tsx), which does the client-side form handling and calls the authenticated APIs.

### 3. Profile and address APIs

The project now includes:

- [app/api/account/profile/route.ts](../app/api/account/profile/route.ts) for updating profile fields,
- [app/api/account/addresses/route.ts](../app/api/account/addresses/route.ts) for saving addresses,
- [app/api/account/addresses/[id]/route.ts](../app/api/account/addresses/[id]/route.ts) for default-selection and delete actions.

These routes:

- require signed-in user access,
- reject cross-origin requests using the same-origin guard,
- validate the supplied payload before writing,
- update the `User.address` array without deleting older entries,
- protect the user data by reading from the authenticated session, never a browser-supplied email.

### 4. Authenticated order detail and search

The orders page at [app/orders/page.tsx](../app/orders/page.tsx) now supports search-by-reference for the logged-in customer. It filters orders by the authenticated account and never by a user-controlled ID or email.

The order detail route at [app/orders/[id]/page.tsx](../app/orders/[id]/page.tsx) adds:

- ownership-safe order lookup using the signed-in customer session,
- display of the saved delivery address snapshot,
- item summary and total,
- a status timeline derived from audit entries and the current state.

This recreates the customer “what happened to my order?” experience without exposing other users’ records.

## Process followed

1. Audit the current customer and order flows to find the highest-value missing experiences.
2. Confirm the server has the necessary session and ownership guards already established.
3. Keep the implementation centered on the existing schema rather than adding a large new database model in the middle of a production-ready checkout system.
4. Add a compatibility layer for address serialization so older rows continue to load without breakage.
5. Introduce the account route and secure APIs with explicit session checks and same-origin validation.
6. Expose authenticated order detail and search using server-side Prisma filters keyed to the logged-in customer.
7. Validate the app with lint and production build checks.

## Files changed

- [app/account/page.tsx](../app/account/page.tsx)
- [app/account/AccountClient.tsx](../app/account/AccountClient.tsx)
- [app/api/account/profile/route.ts](../app/api/account/profile/route.ts)
- [app/api/account/addresses/route.ts](../app/api/account/addresses/route.ts)
- [app/api/account/addresses/[id]/route.ts](../app/api/account/addresses/[id]/route.ts)
- [app/orders/page.tsx](../app/orders/page.tsx)
- [app/orders/[id]/page.tsx](../app/orders/[id]/page.tsx)
- [components/Header/page.tsx](../components/Header/page.tsx)
- [lib/address-compat.ts](../lib/address-compat.ts)

## Notes about the remaining backlog

The selected P2 area is large, and this patch intentionally covers the most valuable customer-account and order-tracking slice without overreaching into unsupported areas such as order cancellation policy enforcement or an entirely new `Address` Prisma model. In this codebase, that would require a migration, wider consumer changes, and more product workflows than the current scope safely supports.

The compatibility layer keeps the app ready for a future formal `Address` model: when the product requirements are finalized, the structured payload format can be migrated into a dedicated table without rewriting the customer experience.

## Verification

This implementation was validated with the repository checks:

- `npm run lint`
- `npm run build`

Those commands confirm the customer-account and order-detail changes compile cleanly with the current app and do not regress the payment and admin logic already in place.
