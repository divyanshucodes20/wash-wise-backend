/*
  Warnings:

  - Added the required column `ratePerKg` to the `LaundryShop` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "LaundryShop" ADD COLUMN     "ratePerKg" DOUBLE PRECISION NOT NULL;
