/*
  Warnings:

  - You are about to drop the column `photoUrl` on the `Admin` table. All the data in the column will be lost.
  - You are about to drop the column `photoUrl` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the column `photoUrl` on the `LaundryShop` table. All the data in the column will be lost.
  - You are about to drop the column `photoUrl` on the `PG` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Admin" DROP COLUMN "photoUrl";

-- AlterTable
ALTER TABLE "Customer" DROP COLUMN "photoUrl";

-- AlterTable
ALTER TABLE "LaundryShop" DROP COLUMN "photoUrl";

-- AlterTable
ALTER TABLE "PG" DROP COLUMN "photoUrl";
