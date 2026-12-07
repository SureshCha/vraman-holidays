import { z } from "zod";
import { ContentStatus } from "@/generated/prisma/enums";

/** Limits shared by the admin dialog, the public form and the API. */
export const TESTIMONIAL_LIMITS = {
  name: 80,
  location: 80,
  content: 2000,
  /** Minimum length for customer-submitted reviews (staff entries can be shorter). */
  customerContentMin: 20,
  bookingRef: 32,
} as const;

const rating = z.coerce
  .number()
  .int("Rating must be a whole number")
  .min(1, "Please choose a rating from 1 to 5")
  .max(5, "Please choose a rating from 1 to 5");

// ── Admin: create / edit (Admin → Testimonials) ───────────────────────────────

export const testimonialAdminSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(TESTIMONIAL_LIMITS.name),
  location: z.string().trim().max(TESTIMONIAL_LIMITS.location).optional(),
  rating,
  content: z.string().trim().min(1, "Review text is required").max(TESTIMONIAL_LIMITS.content),
  imageUrl: z.string().trim().optional(),
  /** Empty string or null = not linked to a package. */
  packageId: z.string().nullable().optional(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  featured: z.boolean().default(false),
});
export type TestimonialAdminInput = z.infer<typeof testimonialAdminSchema>;

export const testimonialStatusSchema = z.nativeEnum(ContentStatus);

// ── Public: "Write a review" form + POST /api/reviews ─────────────────────────

export const reviewSubmissionSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(TESTIMONIAL_LIMITS.name),
  email: z.string().trim().email("Please enter a valid email"),
  location: z.string().trim().max(TESTIMONIAL_LIMITS.location).optional(),
  rating,
  content: z
    .string()
    .trim()
    .min(TESTIMONIAL_LIMITS.customerContentMin, `Please write at least ${TESTIMONIAL_LIMITS.customerContentMin} characters`)
    .max(TESTIMONIAL_LIMITS.content, `Please keep your review under ${TESTIMONIAL_LIMITS.content} characters`),
  /** Optional package the review is about (ignored when a verified booking supplies one). */
  packageId: z.string().optional(),
  /** Optional booking reference; with a matching email it makes the review "verified". */
  bookingRef: z.string().trim().max(TESTIMONIAL_LIMITS.bookingRef).optional(),
  consent: z.boolean().refine((v) => v, "Please confirm we may publish your review"),
  /** Honeypot: hidden from people, so any value means a bot. Checked by the API, not here. */
  website: z.string().optional(),
});
export type ReviewSubmissionInput = z.infer<typeof reviewSubmissionSchema>;
