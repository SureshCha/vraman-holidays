import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";

/** Every /reviews/* page 404s when testimonials are switched off in Settings → Features. */
export default async function ReviewsLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  if (!settings.featureFlags.enableTestimonials) notFound();
  return children;
}
