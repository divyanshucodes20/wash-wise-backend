-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "laundryShopId" TEXT;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_laundryShopId_fkey" FOREIGN KEY ("laundryShopId") REFERENCES "LaundryShop"("id") ON DELETE SET NULL ON UPDATE CASCADE;
