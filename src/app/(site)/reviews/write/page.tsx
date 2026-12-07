import { connection } from "next/server";
import { cacheTag } from "next/cache";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { ReviewForm } from "./ReviewForm";

async function getPublishedPackages() {
  "use cache";
  cacheTag("packages");
  return db.package.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: `Write a Review | ${settings.brand.name}`,
    description: `Travelled with ${settings.brand.name}? Share your experience with future travellers.`,
    robots: { index: false },
  };
}

export default async function WriteReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; package?: string }>;
}) {
  await connection();
  // The /reviews layout already 404s when testimonials are switched off.
  const [settings, { ref, package: packageParam }, packages] = await Promise.all([
    getSettings(),
    searchParams,
    getPublishedPackages(),
  ]);
  const initialPackageId = packages.some((p) => p.id === packageParam) ? packageParam ?? "" : "";
  // Booking refs are short uppercase codes; ignore anything that doesn't look like one.
  const initialBookingRef = ref && /^[A-Za-z0-9_-]{4,32}$/.test(ref) ? ref.toUpperCase() : "";

  return (
    <ReviewForm
      brandName={settings.brand.name}
      packages={packages}
      initialPackageId={initialPackageId}
      initialBookingRef={initialBookingRef}
    />
  );
}
