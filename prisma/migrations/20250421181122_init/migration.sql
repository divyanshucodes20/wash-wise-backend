/*
  Warnings:

  - You are about to drop the column `notes` on the `LaundryEntry` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `Payment` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "LaundryEntry" DROP COLUMN "notes";

-- AlterTable
ALTER TABLE "Payment" DROP COLUMN "notes";
