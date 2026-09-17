# Inventory and Catalog Hardening

## Scope

This change set completes the five catalog/inventory backlog items selected in `ToDo.md`:

- protect concurrent checkout fulfillment from negative stock;
- prevent duplicate saved addresses;
- use canonical `Product` data in the product detail view;
- isolate the old `Jaquar_Items` and `Alca_Plast_Items` tables;
- add inventory history, import validation, reconciliation, and admin audit logging.

## Concepts and safety model

### Checkout stock safety

Payment initialization still snapshots canonical product IDs, prices, names, images, and quantities from Prisma. Final fulfillment in `lib/orders.ts` is the authoritative boundary. Each item is updated with a conditional `current_stock >= quantity` predicate inside the same transaction that creates the order and marks the checkout intent fulfilled. If a competing order consumes the remaining units first, the update affects zero rows and the whole transaction rolls back. The payment may still need operational recovery, but the database cannot create an order with a negative stock balance.

Successful fulfillment also writes an `InventoryAdjustment` row with source `ORDER`, so stock history includes sales as well as manual corrections.

### Address deduplication

User address creation and customer address updates use parameterized PostgreSQL array predicates. The append occurs only when the value is not already present, while PostgreSQL serializes concurrent updates to the same row. The order path applies the same rule inside its transaction. This avoids relying on a stale client list or a prior read to decide whether an address is new.

The existing array representation is retained for compatibility. A normalized `Address` model remains a separate future migration if labels, defaults, or structured fields are needed.

### Canonical product detail data

`app/products/productView/[id]/page.tsx` now passes the fetched `Product` relation data directly to the client component. The old fabricated ID, manufacturer, collection, and mock product object were removed. Cart requests still identify the canonical model as `Product`; the server continues to ignore cookie prices and names at payment initialization.

### Legacy table isolation

The old tables remain in the database to avoid silently deleting historical data. Application catalog and checkout code do not use them. The seed and category update scripts now write to `Product`. `prisma/clear.ts` is still a legacy maintenance script and must not be used as a production data operation. Any future archival or deletion of the two old tables requires an explicit data export and a separately reviewed migration.

### Inventory history and audit

Two new models are introduced:

- `InventoryAdjustment`: product, signed quantity delta, before/after stock, reason, source, actor, and timestamp.
- `AuditLog`: actor, action, entity, entity ID, metadata, and timestamp.

Admin stock adjustments and order-status changes write their business change and audit record in one transaction. Admin stock decreases are conditionally rejected when they would make stock negative. Manual adjustments use source `ADMIN`; order fulfillment uses source `ORDER`.

CSV seed/update paths validate required code, manufacturer, and category values plus non-negative integer inventory fields. Categories must already exist. The update path writes canonical `Product` rows and never updates the legacy Alca table.

`npm run reconcile:inventory` is a read-only check for negative values, `current_stock > total`, and duplicate product codes. It exits non-zero when it finds issues.

## Database migration

`prisma/migrations/20260917140000_add_inventory_audit/migration.sql` creates only the new audit tables, their indexes, the product stock index, and the product foreign key. It does not alter or drop the legacy tables.

Automatic `prisma migrate dev` could not generate/apply this migration because the existing shadow migration `20260915090726_intent_added` fails before this change: it drops a default on `Order.deliveryAddress` before that column exists. No reset, migration rewrite, or destructive database command was run. Resolve that pre-existing migration-chain issue in a reviewed migration-history change before applying pending migrations to a development or production database.

Recommended release sequence:

1. Back up the database and resolve the historical shadow-database failure.
2. Run `npx prisma migrate status` and confirm the expected migration history.
3. Apply migrations with `prisma migrate deploy` in the controlled deployment step.
4. Run `npm run reconcile:inventory` against the target database.
5. Verify one admin stock adjustment, one order fulfillment, and one order-status audit entry.

## Verification performed

- `npx prisma generate`
- `npx tsc --noEmit`
- `npm run lint`
- `git diff --check`

The automated migration command was attempted and stopped at the pre-existing shadow migration error described above. The new migration SQL is forward-only and was not applied automatically.

## Files changed

- `prisma/schema.prisma`: audit and inventory models plus stock index.
- `lib/orders.ts`: conditional stock fulfillment, address deduplication, and order inventory history.
- `app/api/account/addresses/route.ts`: atomic duplicate-free address append.
- `app/products/productView/[id]/page.tsx` and `clientSide.tsx`: canonical product data.
- `app/admin/actions.ts` and `app/admin/page.tsx`: admin stock adjustment and visible history/audit writes.
- `lib/inventory.ts`, `prisma/seed.ts`, and `prisma/update.ts`: import validation and canonical writes.
- `prisma/reconcile-inventory.ts`: read-only reconciliation check.
- `prisma/migrations/20260917140000_add_inventory_audit/migration.sql`: forward database migration.
