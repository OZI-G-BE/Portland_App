-- The delivery address column is created by the following migration.
-- Keep this historical migration safe for fresh shadow databases and for
-- databases where the column already existed when this migration ran.
DO $$
BEGIN
	IF EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = current_schema()
			AND table_name = 'Order'
			AND column_name = 'deliveryAddress'
	) THEN
		ALTER TABLE "Order" ALTER COLUMN "deliveryAddress" DROP DEFAULT;
	END IF;
END $$;
