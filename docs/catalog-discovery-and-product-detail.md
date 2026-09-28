# Catalog Discovery and Product Detail

This document records the catalog search/filter and product-detail improvements.

## Catalog behavior

- Manufacturer and category landing cards show the number of associated products. Counts come from Prisma relation `_count` values and do not require loading each product.
- The catalog page has a GET form for search, sorting, minimum/maximum price, and in-stock availability. Search matches product code, description, or collection without case sensitivity.
- Filters and sort order are applied in Prisma before pagination. The result count and page of products are queried together, and pagination links preserve the active query values.
- Price ordering places products without a price after priced products. Invalid sort and price query values are ignored; malformed filter route values still use the existing not-found behavior.
- Product cards show stock messaging and use a local no-image graphic when their image URL is absent, blank, or the literal `undefined` value. A valid image URL is displayed with descriptive product alt text.

## Product detail behavior

- The product image can be enlarged in an accessible overlay dialog and closed with its close button, backdrop, or Escape key. The stored image has descriptive alt text; the thumbnail is decorative because the data model currently supplies only one image.
- When the image URL is absent, blank, or `undefined`, the detail page displays the same local no-image graphic and disables the zoom action.
- Product details report available stock or an explicit out-of-stock state. Quantity controls cannot exceed the current stock, and adding an out-of-stock product is disabled. The existing server action remains the authoritative stock check.
- Up to four in-stock products from the same category are shown as related products. Missing or invalid product IDs continue to use the route's not-found state.

## Implementation methods

- Kept catalog reads in the shared server-side Prisma query module. A composable `where` condition applies relation, text, price, and availability filters; `findMany` and `count` run concurrently, and pagination stays database-side.
- Used native GET form controls and Next.js `searchParams` so search/filter state is shareable and works without adding a client-side state layer.
- Used Prisma relation counts on manufacturer/category queries to display counts on the home filter cards.
- Added a small client component only for gallery zoom state. Product data, related products, counts, search, and filtering remain server-rendered.
- Reused a static asset in `public/no-image.svg` for both product cards and detail pages rather than making a remote request for a substitute product photo.

## Files changed

- `components/functions/fetchTable.ts`: extended the shared product filter and sort types, added server-side query conditions, and added the related-product query.
- `app/products/[id]/page.tsx`: added URL-backed search, sort, price, availability controls, and filter-preserving pagination.
- `app/page.tsx`: fetched manufacturer/category product counts alongside the filter records.
- `components/card/page.tsx`: displayed the product count on each manufacturer/category card.
- `components/ItemCard/page.tsx`: used the no-image graphic when `isValidUrl` is false, added descriptive alt text and stock messaging, and retained a single semantic details link.
- `public/no-image.svg`: added the shared local missing-image graphic.
- `app/products/productView/ProductGallery.tsx`: added the responsive single-image gallery, thumbnail, missing-image state, and zoom dialog.
- `app/products/productView/[id]/page.tsx`: connected the gallery and added same-category related products.
- `app/products/productView/clientSide.tsx`: added stock messaging, stock-bounded quantity controls, out-of-stock disabled state, and a valid cart image fallback.
- `ToDo.md`: marked the two completed catalog/product-detail backlog items and linked this document.

## Data model limitation

`Product` stores one scalar `Image_URL`, not an array or related image records. The current gallery therefore presents one image and its thumbnail; it does not fabricate additional angles. Supporting multiple selectable photos requires a future schema and product-image data migration.

## Verification

- `npx tsc --noEmit` passed after the catalog changes and again after the product-detail changes.
- `npm run lint` passed.
- `npm run build` passed, including Prisma Client generation and the Next.js production build.
- `git diff --check` found no whitespace errors.