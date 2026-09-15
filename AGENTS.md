<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## E-Commerce Architecture Rules

### 1. Server Components vs. Client Components
- **Default to React Server Components (RSC)** for product listings, PDPs (Product Detail Pages), and static content.
- Use `"use client"` **only** for highly interactive components (e.g., Mini-cart toggle, Add-to-Cart buttons, Checkout forms).
- Avoid heavy client-side serialization across the RSC boundary.

### 2. Mutation & Data Flow
- Use **Server Actions (`"use server"`)** for all e-commerce mutations (e.g., adding to cart, updating quantities, applying promo codes).
- Authenticate and authorize Server Actions exactly like standard API routes.
- Return structured `Result` or `{ success: boolean, error?: string }` objects from actions.
- Always utilize `revalidatePath` or `revalidateTag` immediately after cart/checkout mutations to invalidate the cache.

### 3. Preventing Performance Waterfalls
- Never await independent async calls sequentially in RSCs. Use `Promise.all()` for fetching concurrent data (e.g., fetching product details + related products concurrently).

## Strict Boundaries & Safety

### Checkout & Payments
- **NEVER** handle raw credit card data or payment processing directly in frontend components.
- All checkout and payment orchestration must go strictly through server-side routes (`/app/api/checkout`) or server actions communicating securely with [Paystack](https://paystack.com)
- Do not modify checkout step state via generic global client state; use official SDK workflows.

### Local Norms
- Do not create random utility or service files. All third-party e-commerce API wrappers (e.g., Shopify, BigCommerce, Medusa) must be strictly isolated inside `/lib/api/`.

## Technical Stack & Execution

- **Package Manager:** `pnpm` (Always use `pnpm add` for dependencies)
- **Styling:** Tailwind CSS (Prefer utility classes over custom CSS)
- **Build Command:** `pnpm build`
- **Typecheck Command:** `pnpm build:tsc` (or `tsc --noEmit`)

## Agent Self-Correction
- If the build or typecheck command fails, let the compiler/linter error drive your next fix. Do not guess.
- If you find an outdated pattern or a specific fix that works best for our e-commerce setup, append it to the "Local Norms" section.
