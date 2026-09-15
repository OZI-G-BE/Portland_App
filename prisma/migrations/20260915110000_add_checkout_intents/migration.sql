-- Stores the canonical checkout snapshot used during payment reconciliation.
CREATE TABLE "CheckoutIntent" (
  "id" SERIAL NOT NULL,
  "reference" TEXT NOT NULL,
  "userEmail" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "currency" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "cart" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CheckoutIntent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CheckoutIntent_reference_key" ON "CheckoutIntent"("reference");
CREATE INDEX "CheckoutIntent_userEmail_status_idx" ON "CheckoutIntent"("userEmail", "status");