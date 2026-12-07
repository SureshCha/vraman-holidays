"use server";

import { requireEditor, requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { logAction } from "@/lib/audit";
import { safeMediaUrl } from "@/lib/media";
import { revalidatePath, revalidateTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { testimonialAdminSchema, testimonialStatusSchema } from "@/lib/validators/testimonial";

type ActionResult<T = void> = { success: true; data: T } | { success: false; error: string };

const PHOTO_ERROR = "Photo must be a web link (https://…) from the media library";

/** Testimonials appear on /reviews, the homepage/CMS section and package pages —
 *  all cached under the "testimonials" tag. The admin list re-renders with fresh rows. */
function revalidateTestimonials() {
  revalidateTag("testimonials", "max");
  revalidatePath("/admin/testimonials");
}

function prismaCode(err: unknown): string | undefined {
  return (err as { code?: string })?.code;
}

/** Shared tail of the one-field admin edits: check role, update, audit, revalidate. */
async function updateTestimonial(
  id: string,
  data: Prisma.TestimonialUpdateInput,
  action: string
): Promise<ActionResult> {
  const session = await requireEditor();
  if (!session) return { success: false, error: "Unauthorized" };
  await db.testimonial.update({ where: { id }, data });
  logAction(session.user.id, action, "Testimonial", id, data as Record<string, unknown>);
  revalidateTestimonials();
  return { success: true, data: undefined };
}

/**
 * Create (id = null) or edit a testimonial from the admin panel.
 * Never touches email / source / bookingId: staff can fix wording but cannot
 * make a review "verified" — only a real booking match in /api/reviews can.
 */
export async function upsertTestimonial(
  id: string | null,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const session = await requireEditor();
  if (!session) return { success: false, error: "Unauthorized" };

  const parsed = testimonialAdminSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { imageUrl, location, packageId, ...rest } = parsed.data;

  const image = safeMediaUrl(imageUrl);
  if (imageUrl && !image) return { success: false, error: PHOTO_ERROR };

  const data = { ...rest, location: location || null, imageUrl: image, packageId: packageId || null };

  let savedId: string;
  try {
    savedId = id
      ? (await db.testimonial.update({ where: { id }, data, select: { id: true } })).id
      : (await db.testimonial.create({ data: { ...data, source: "ADMIN" }, select: { id: true } })).id;
  } catch (err) {
    if (prismaCode(err) === "P2025") return { success: false, error: "Testimonial not found" };
    if (prismaCode(err) === "P2003") return { success: false, error: "Selected package no longer exists" };
    throw err;
  }

  logAction(session.user.id, id ? "testimonial.updated" : "testimonial.created", "Testimonial", savedId, {
    status: data.status,
    featured: data.featured,
    packageId: data.packageId,
  });
  revalidateTestimonials();
  return { success: true, data: { id: savedId } };
}

export async function updateTestimonialStatus(id: string, status: unknown): Promise<ActionResult> {
  const parsed = testimonialStatusSchema.safeParse(status);
  if (!parsed.success) return { success: false, error: "Invalid status" };
  return updateTestimonial(id, { status: parsed.data }, "testimonial.status_change");
}

export async function toggleTestimonialFeatured(id: string, featured: boolean): Promise<ActionResult> {
  return updateTestimonial(id, { featured: featured === true }, "testimonial.featured_change");
}

export async function updateTestimonialImage(id: string, imageUrl: string): Promise<ActionResult> {
  const image = safeMediaUrl(imageUrl);
  if (imageUrl && !image) return { success: false, error: PHOTO_ERROR };
  return updateTestimonial(id, { imageUrl: image }, "testimonial.photo_change");
}

export async function deleteTestimonial(id: string): Promise<ActionResult> {
  const session = await requireAdmin();
  if (!session) return { success: false, error: "Unauthorized" };

  await db.testimonial.delete({ where: { id } });
  logAction(session.user.id, "testimonial.deleted", "Testimonial", id);
  revalidateTestimonials();
  return { success: true, data: undefined };
}
