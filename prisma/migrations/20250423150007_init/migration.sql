-- DropForeignKey
ALTER TABLE "Customer" DROP CONSTRAINT "Customer_laundryShopId_fkey";

-- DropForeignKey
ALTER TABLE "Customer" DROP CONSTRAINT "Customer_pgId_fkey";

-- AlterTable
ALTER TABLE "LaundryShop" ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "PG" ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_pgId_fkey" FOREIGN KEY ("pgId") REFERENCES "PG"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_laundryShopId_fkey" FOREIGN KEY ("laundryShopId") REFERENCES "LaundryShop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
