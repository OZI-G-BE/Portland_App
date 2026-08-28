-- CreateTable
CREATE TABLE "jaquaritems" (
    "id" SERIAL NOT NULL,
    "manufacturer" TEXT NOT NULL DEFAULT 'Jaquar',
    "collection" TEXT,
    "code" TEXT NOT NULL,
    "item_description" TEXT,
    "price" INTEGER,
    "current_stock" INTEGER,
    "new_stock" INTEGER,
    "total" INTEGER,

    CONSTRAINT "jaquaritems_pkey" PRIMARY KEY ("id")
);
