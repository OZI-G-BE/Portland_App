-- The delivery-address migration is recorded as applied in some databases,
-- but the column is absent. Repair the schema without changing existing rows.
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "deliveryAddress" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Order"
  ALTER COLUMN "deliveryAddress" DROP DEFAULT;