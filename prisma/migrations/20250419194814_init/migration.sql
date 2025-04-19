/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `LaundryShop` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[email]` on the table `PG` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `email` to the `LaundryShop` table without a default value. This is not possible if the table is not empty.
  - Added the required column `email` to the `PG` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "LaundryShop" ADD COLUMN     "email" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "PG" ADD COLUMN     "email" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "LaundryShop_email_key" ON "LaundryShop"("email");

-- CreateIndex
CREATE UNIQUE INDEX "PG_email_key" ON "PG"("email");
