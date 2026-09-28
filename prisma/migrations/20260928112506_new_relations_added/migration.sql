-- CreateIndex
CREATE INDEX "CheckoutIntent_reference_status_idx" ON "CheckoutIntent"("reference", "status");

-- CreateIndex
CREATE INDEX "CheckoutIntent_userId_status_createdAt_idx" ON "CheckoutIntent"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Customer_email_idx" ON "Customer"("email");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_customerId_createdAt_idx" ON "Order"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "Product_code_idx" ON "Product"("code");
