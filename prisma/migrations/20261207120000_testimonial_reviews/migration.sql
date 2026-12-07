-- CreateEnum
CREATE TYPE "TestimonialSource" AS ENUM ('ADMIN', 'CUSTOMER');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "reviewRequestedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Testimonial" ADD COLUMN     "bookingId" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "source" "TestimonialSource" NOT NULL DEFAULT 'ADMIN';

-- CreateIndex
CREATE UNIQUE INDEX "Testimonial_bookingId_key" ON "Testimonial"("bookingId");

-- CreateIndex
CREATE INDEX "Testimonial_status_featured_idx" ON "Testimonial"("status", "featured");

-- AddForeignKey
ALTER TABLE "Testimonial" ADD CONSTRAINT "Testimonial_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Data: add the review-request email subject to Settings → Email so staff can
-- edit it (the settings editor only shows keys already stored). Idempotent:
-- only touches the row when the key is missing; uses the stored brand name.
UPDATE "SiteSettings"
SET "emailTemplates" = "emailTemplates" || jsonb_build_object(
  'reviewRequestSubject',
  'How was your trip with ' || COALESCE(NULLIF("brand"->>'name', ''), 'us') || '?'
)
WHERE jsonb_typeof("emailTemplates") = 'object'
  AND NOT ("emailTemplates" ? 'reviewRequestSubject');
