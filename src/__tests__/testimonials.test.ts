import { describe, it, expect } from "vitest";
import {
  testimonialAdminSchema,
  testimonialStatusSchema,
  reviewSubmissionSchema,
} from "@/lib/validators/testimonial";
import { isPathEnabled, filterNavByFeatures } from "@/lib/feature-paths";
import type { FeatureFlags } from "@/lib/settings";

// ─── Admin create/edit schema ────────────────────────────────────────────────

describe("testimonialAdminSchema", () => {
  const valid = {
    name: "Sarah Johnson",
    location: "London, UK",
    rating: 5,
    content: "Wonderful trek.",
    imageUrl: "",
    packageId: null,
    status: "PUBLISHED",
    featured: true,
  };

  it("accepts a valid testimonial", () => {
    expect(testimonialAdminSchema.safeParse(valid).success).toBe(true);
  });

  it("defaults status to DRAFT and featured to false", () => {
    const r = testimonialAdminSchema.safeParse({ name: "A", rating: 4, content: "Good" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.status).toBe("DRAFT");
      expect(r.data.featured).toBe(false);
    }
  });

  it("coerces a string rating from a form", () => {
    const r = testimonialAdminSchema.safeParse({ ...valid, rating: "3" });
    expect(r.success && r.data.rating).toBe(3);
  });

  it.each([0, 6, 2.5])("rejects rating %s", (rating) => {
    expect(testimonialAdminSchema.safeParse({ ...valid, rating }).success).toBe(false);
  });

  it("rejects blank name and blank content (after trimming)", () => {
    expect(testimonialAdminSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
    expect(testimonialAdminSchema.safeParse({ ...valid, content: "  " }).success).toBe(false);
  });

  it("rejects content over 2000 characters", () => {
    expect(testimonialAdminSchema.safeParse({ ...valid, content: "x".repeat(2001) }).success).toBe(false);
  });

  it("rejects an unknown status", () => {
    expect(testimonialAdminSchema.safeParse({ ...valid, status: "LIVE" }).success).toBe(false);
  });
});

describe("testimonialStatusSchema", () => {
  it("accepts the three content statuses only", () => {
    for (const s of ["DRAFT", "PUBLISHED", "ARCHIVED"]) {
      expect(testimonialStatusSchema.safeParse(s).success).toBe(true);
    }
    expect(testimonialStatusSchema.safeParse("DELETED").success).toBe(false);
  });
});

// ─── Public review submission ────────────────────────────────────────────────

describe("reviewSubmissionSchema", () => {
  const valid = {
    name: "Rajesh Sharma",
    email: "rajesh@example.com",
    location: "Delhi, India",
    rating: 5,
    content: "The Golden Triangle tour was superb from start to finish.",
    packageId: "",
    bookingRef: "",
    consent: true,
    website: "",
  };

  it("accepts a valid submission", () => {
    expect(reviewSubmissionSchema.safeParse(valid).success).toBe(true);
  });

  it("requires consent to publish", () => {
    const r = reviewSubmissionSchema.safeParse({ ...valid, consent: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.path).toEqual(["consent"]);
  });

  it("requires a rating between 1 and 5 (0 = not chosen yet)", () => {
    expect(reviewSubmissionSchema.safeParse({ ...valid, rating: 0 }).success).toBe(false);
  });

  it("requires at least 20 characters of review text", () => {
    expect(reviewSubmissionSchema.safeParse({ ...valid, content: "Great trip!" }).success).toBe(false);
  });

  it("requires a valid email", () => {
    expect(reviewSubmissionSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });

  it("does not reject a filled honeypot (the API drops it silently)", () => {
    expect(reviewSubmissionSchema.safeParse({ ...valid, website: "http://spam" }).success).toBe(true);
  });

  it("trims the booking reference", () => {
    const r = reviewSubmissionSchema.safeParse({ ...valid, bookingRef: "  AB12CD34EF  " });
    expect(r.success && r.data.bookingRef).toBe("AB12CD34EF");
  });
});

// ─── Feature-gated paths (menus + sitemap) ────────────────────────────────────

const flags = (enableTestimonials: boolean) => ({ enableTestimonials }) as FeatureFlags;

describe("isPathEnabled", () => {
  it.each(["/reviews", "/reviews/write", "/reviews?ref=X", "/reviews#top", " /reviews "])(
    "hides %s when testimonials are off",
    (href) => {
      expect(isPathEnabled(href, flags(false))).toBe(false);
      expect(isPathEnabled(href, flags(true))).toBe(true);
    }
  );

  it.each(["/reviewsfoo", "/packages/reviews", "https://example.com/reviews", "/"])(
    "never hides %s",
    (href) => {
      expect(isPathEnabled(href, flags(false))).toBe(true);
    }
  );
});

describe("filterNavByFeatures", () => {
  const nav = [
    { href: "/", children: [] },
    { href: "/reviews" },
    { href: "/stories", children: [{ href: "/blog" }, { href: "/reviews" }] },
  ];

  it("keeps everything when testimonials are enabled", () => {
    expect(filterNavByFeatures(nav, flags(true))).toEqual(nav);
  });

  it("drops reviews links, including nested children, when disabled", () => {
    expect(filterNavByFeatures(nav, flags(false))).toEqual([
      { href: "/", children: [] },
      { href: "/stories", children: [{ href: "/blog" }] },
    ]);
  });
});
