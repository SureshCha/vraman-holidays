import type { FeatureFlags } from "@/lib/settings";
import { REVIEWS_PATH } from "@/lib/testimonials";

/**
 * Site sections that a feature flag (Admin → Settings → Features) switches off
 * as a whole. When a flag is false, links into its section are dropped from
 * the menus and the sitemap, so nothing points at a 404. Add an entry here to
 * gate another section; no other change is needed for nav or sitemap.
 */
const FEATURE_PATHS: Partial<Record<keyof FeatureFlags, string>> = {
  enableTestimonials: REVIEWS_PATH,
};

/** True for a site link at or under `prefix` (/x, /x/y, /x?q, /x#h). */
function isUnder(href: string, prefix: string): boolean {
  const path = href.trim();
  return path === prefix || ["/", "?", "#"].some((sep) => path.startsWith(prefix + sep));
}

/** False when `href` points into a section whose feature flag is off. */
export function isPathEnabled(href: string, flags: FeatureFlags): boolean {
  return Object.entries(FEATURE_PATHS).every(
    ([flag, prefix]) => Boolean(flags[flag as keyof FeatureFlags]) || !isUnder(href, prefix)
  );
}

interface NavLike {
  href: string;
  children?: NavLike[];
}

/** Removes menu items (and nested children) that link into a switched-off section. */
export function filterNavByFeatures<T extends NavLike>(items: T[], flags: FeatureFlags): T[] {
  return items
    .filter((item) => isPathEnabled(item.href, flags))
    .map((item) => (item.children ? { ...item, children: filterNavByFeatures(item.children, flags) } : item));
}
