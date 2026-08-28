-- CreateTable
CREATE TABLE "JaquarItems" (
    "id" SERIAL NOT NULL,
    "manufacturer" TEXT NOT NULL DEFAULT 'Jaquar',
    "collection" TEXT,
    "code" TEXT NOT NULL,
    "item_description" TEXT,
    "price" INTEGER,
    "current_stock" INTEGER,

    CONSTRAINT "JaquarItems_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JaquarItems_code_key" ON "JaquarItems"("code");
