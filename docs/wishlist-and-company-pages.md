# Wishlist and Company Pages

This document records the implementation of the saved-products workflow and the real About and Contact pages.

## Saved products

### Method used

- Added a `WishlistItem` join model between authenticated `User` records and catalog `Product` records.
- Enforced one saved item per user and product with a compound unique constraint.
- Added cascade deletion for users and products so saved-product rows cannot become orphaned.
- Added an authenticated `/api/wishlist` route. `GET` returns the current user's saved product IDs. `POST` validates the same-origin request, session, product ID, user, and product, then idempotently saves or removes the product.
- Added the Save/Saved control to product detail pages. The control loads the current saved state and reports sign-in or mutation errors through the existing live status region.
- Added saved products to the account page with links back to product details and an authenticated Remove action.

### Files changed

- `prisma/schema.prisma`: added `WishlistItem` and User/Product relations.
- `prisma/migrations/20260928120000_add_wishlist_items/migration.sql`: creates the table, indexes, unique constraint, and foreign keys.
- `app/api/wishlist/route.ts`: implements authenticated read and save/remove operations.
- `app/products/productView/clientSide.tsx`: adds saved-state loading and the Save/Saved product action.
- `app/account/page.tsx`: loads the signed-in user's saved catalog products.
- `app/account/AccountClient.tsx`: displays and removes saved products.
- `ToDo.md`: marks the saved-products backlog item complete.

The migration must be applied in each deployed database with the normal Prisma deployment workflow before customers use the saved-products controls.

## About and Contact pages

### Method used

- Added server-rendered `/about` and `/contact` routes using the existing Tailwind styling conventions.
- Replaced footer placeholder navigation with real links to those routes.
- Removed unsupported footer links for FAQ, installation, warranty, social profiles, privacy, and terms rather than presenting dead destinations.
- Added working `mailto:` and `tel:` links on the Contact page using the existing Portland contact details.

### Files changed

- `app/about/page.tsx`: adds the company and service overview.
- `app/contact/page.tsx`: adds direct email and phone contact options.
- `components/Footer/page.tsx`: links to the new pages and removes placeholder links.
- `ToDo.md`: marks the About and Contact backlog item complete.

## Verification

- `npm run build` passed, including Prisma Client generation and the Next.js production build.
- `npm run lint` passed with no ESLint output.