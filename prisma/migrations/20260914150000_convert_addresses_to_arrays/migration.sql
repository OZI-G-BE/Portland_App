ALTER TABLE "User"
  ALTER COLUMN "address" TYPE TEXT[]
  USING CASE
    WHEN "address" IS NULL OR "address" = '' THEN ARRAY[]::TEXT[]
    ELSE ARRAY["address"]::TEXT[]
  END,
  ALTER COLUMN "address" SET DEFAULT ARRAY[]::TEXT[],
  ALTER COLUMN "address" SET NOT NULL;

ALTER TABLE "Customer"
  ALTER COLUMN "address" TYPE TEXT[]
  USING CASE
    WHEN "address" IS NULL OR "address" = '' THEN ARRAY[]::TEXT[]
    ELSE ARRAY["address"]::TEXT[]
  END,
  ALTER COLUMN "address" SET DEFAULT ARRAY[]::TEXT[],
  ALTER COLUMN "address" SET NOT NULL;