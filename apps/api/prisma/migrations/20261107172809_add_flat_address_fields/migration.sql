-- DropForeignKey
ALTER TABLE "addresses" DROP CONSTRAINT "addresses_locationId_fkey";

-- AlterTable
ALTER TABLE "addresses" ADD COLUMN     "addressLine1" TEXT,
ADD COLUMN     "addressLine2" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "country" TEXT NOT NULL DEFAULT 'Ethiopia',
ADD COLUMN     "region" TEXT,
ALTER COLUMN "locationId" DROP NOT NULL,
ALTER COLUMN "streetAddress" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
