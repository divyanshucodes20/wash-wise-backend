/*
  Warnings:

  - You are about to drop the column `heavyItems` on the `LaundryEntry` table. All the data in the column will be lost.
  - You are about to drop the column `isAccepted` on the `LaundryItem` table. All the data in the column will be lost.
  - You are about to drop the column `isHeavy` on the `LaundryItem` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "LaundryEntry" DROP COLUMN "heavyItems",
ADD COLUMN     "deliveredDate" TIMESTAMP(3),
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "pgId" TEXT,
ALTER COLUMN "overLimit" SET DEFAULT false;

-- AlterTable
ALTER TABLE "LaundryItem" DROP COLUMN "isAccepted",
DROP COLUMN "isHeavy",
ADD COLUMN     "charge" DOUBLE PRECISION,
ADD COLUMN     "isAcceptable" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "customerId" TEXT NOT NULL,
    "laundryEntryId" TEXT,
    "laundryShopId" TEXT NOT NULL,
    "paidDate" TIMESTAMP(3),
    "paid" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "LaundryEntry" ADD CONSTRAINT "LaundryEntry_pgId_fkey" FOREIGN KEY ("pgId") REFERENCES "PG"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_laundryEntryId_fkey" FOREIGN KEY ("laundryEntryId") REFERENCES "LaundryEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_laundryShopId_fkey" FOREIGN KEY ("laundryShopId") REFERENCES "LaundryShop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
