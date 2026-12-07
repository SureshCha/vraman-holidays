import "server-only";
import { cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

/** A testimonial as public pages may show it: never the reviewer's email or booking. */
export interface PublicTestimonial {
  id: string;
  name: string;
  location: string | null;
  rating: number;
  content: string;
  imageUrl: string | null;
  /** True only for reviews matched to a real booking. */
  verified: boolean;
  /** The linked package, when it is published. */
  package: { title: string; slug: string } | null;
}

interface Options {
  /** Only reviews linked to this package. */
  packageSlug?: string;
  limit?: number;
  /** Staff-picked featured reviews first (otherwise newest first). */
  featuredFirst?: boolean;
}

async function queryPublishedTestimonials({ packageSlug, limit, featuredFirst }: Options): Promise<PublicTestimonial[]> {
  "use cache";
  cacheTag("testimonials");
  const rows = await db.testimonial.findMany({
    where: { status: "PUBLISHED", ...(packageSlug ? { package: { slug: packageSlug } } : {}) },
    orderBy: featuredFirst ? [{ featured: "desc" }, { createdAt: "desc" }] : { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      name: true,
      location: true,
      rating: true,
      content: true,
      imageUrl: true,
      bookingId: true,
      package: { select: { title: true, slug: true, status: true } },
    },
  });
  return rows.map(({ bookingId, package: pkg, ...t }) => ({
    ...t,
    verified: bookingId !== null,
    package: pkg && pkg.status === "PUBLISHED" ? { title: pkg.title, slug: pkg.slug } : null,
  }));
}

/**
 * The single read path for testimonials on public pages. Returns [] when
 * testimonials are switched off in Settings → Features, so callers need no
 * flag check of their own.
 */
export async function getPublicTestimonials(options: Options = {}): Promise<PublicTestimonial[]> {
  const settings = await getSettings();
  if (!settings.featureFlags.enableTestimonials) return [];
  return queryPublishedTestimonials(options);
}
