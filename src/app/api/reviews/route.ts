import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { reviewSubmissionSchema } from "@/lib/validators/testimonial";
import { sendAdminNotification } from "@/lib/email/send";

const ALREADY_REVIEWED = "A review for this booking has already been submitted. Thank you!";

/**
 * Public "Write a review" submission. Reviews are always saved as DRAFT and
 * only appear on the site after staff publish them in Admin → Testimonials.
 *
 * A review is "verified" (linked to the booking, package taken from it) only
 * when the booking reference AND the primary traveller's email both match a
 * CONFIRMED or COMPLETED booking. Any mismatch is saved as an ordinary,
 * unverified review, so the response never reveals whether a reference exists.
 */
export async function POST(req: NextRequest) {
  const settings = await getSettings();
  if (!settings.featureFlags.enableTestimonials) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!checkRateLimit(`review:${clientIp(req)}`, 3, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many reviews from this connection. Please try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = reviewSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { name, email, location, rating, content, packageId, bookingRef, website } = parsed.data;

  // Honeypot filled in → almost certainly a bot. Pretend success, save nothing.
  if (website?.trim()) {
    return NextResponse.json({ success: true, verified: false }, { status: 201 });
  }

  // bookingRef is already trimmed by the schema; refs are stored uppercase.
  const ref = bookingRef?.toUpperCase();
  const [visiblePackage, booking] = await Promise.all([
    // Only accept a package the visitor could actually see.
    packageId
      ? db.package.findUnique({ where: { id: packageId, status: "PUBLISHED" }, select: { id: true } })
      : null,
    ref
      ? db.booking.findUnique({
          where: { bookingRef: ref },
          select: {
            id: true,
            status: true,
            packageId: true,
            travellers: { where: { isPrimary: true }, take: 1, select: { email: true } },
            testimonial: { select: { id: true } },
          },
        })
      : null,
  ]);

  const bookedEmail = booking?.travellers[0]?.email?.trim().toLowerCase();
  const verifiedBooking =
    booking &&
    (booking.status === "CONFIRMED" || booking.status === "COMPLETED") &&
    !!bookedEmail &&
    bookedEmail === email.toLowerCase()
      ? booking
      : null;
  if (verifiedBooking?.testimonial) {
    return NextResponse.json({ error: ALREADY_REVIEWED }, { status: 409 });
  }
  const bookingId = verifiedBooking?.id ?? null;
  const linkedPackageId = verifiedBooking?.packageId ?? visiblePackage?.id ?? null;

  let reviewId: string;
  try {
    const review = await db.testimonial.create({
      data: {
        name,
        email,
        location: location || null,
        rating,
        content,
        packageId: linkedPackageId,
        bookingId,
        status: "DRAFT",
        source: "CUSTOMER",
      },
      select: { id: true },
    });
    reviewId = review.id;
  } catch (err) {
    // Two submissions for the same booking at once: the unique bookingId wins once.
    if ((err as { code?: string })?.code === "P2002") {
      return NextResponse.json({ error: ALREADY_REVIEWED }, { status: 409 });
    }
    console.error("Review submission failed:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  sendAdminNotification("review", reviewId).catch(() => {});

  return NextResponse.json({ success: true, verified: bookingId !== null }, { status: 201 });
}
