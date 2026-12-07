"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import { FieldError } from "@/components/admin/FieldError";
import {
  reviewSubmissionSchema,
  TESTIMONIAL_LIMITS,
  type ReviewSubmissionInput,
} from "@/lib/validators/testimonial";
import { REVIEWS_PATH } from "@/lib/testimonials";

interface Props {
  brandName: string;
  packages: { id: string; title: string }[];
  initialPackageId: string;
  initialBookingRef: string;
}

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function ReviewForm({ brandName, packages, initialPackageId, initialBookingRef }: Props) {
  const [result, setResult] = useState<{ verified: boolean } | null>(null);
  const [hoverRating, setHoverRating] = useState(0);

  const form = useForm<ReviewSubmissionInput>({
    resolver: zodResolver(reviewSubmissionSchema) as Resolver<ReviewSubmissionInput>,
    defaultValues: {
      name: "",
      email: "",
      location: "",
      rating: 0,
      content: "",
      packageId: initialPackageId,
      bookingRef: initialBookingRef,
      consent: false,
      website: "",
    },
  });
  const { errors, isSubmitting } = form.formState;
  const rating = Number(useWatch({ control: form.control, name: "rating" })) || 0;
  const contentLength = (useWatch({ control: form.control, name: "content" }) ?? "").length;
  const consent = useWatch({ control: form.control, name: "consent" });

  // react-hook-form keeps isSubmitting true while this async handler runs.
  async function onSubmit(data: ReviewSubmissionInput) {
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json().catch(() => ({}))) as { verified?: boolean; error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Could not send your review. Please try again.");
        return;
      }
      setResult({ verified: json.verified === true });
    } catch {
      toast.error("Network error. Please try again.");
    }
  }

  if (result) {
    return (
      <main className="container mx-auto px-4 py-20 text-center max-w-md">
        <h1 className="text-2xl font-bold mb-3">Thank you for your review!</h1>
        <p className="text-muted-foreground">
          Our team will take a quick look, and it will appear on the site once approved.
        </p>
        {form.getValues("bookingRef") && !result.verified && (
          <p className="text-sm text-muted-foreground mt-3">
            We couldn&apos;t match the booking reference to the email you entered, so it won&apos;t carry a
            &ldquo;verified traveller&rdquo; badge. That&apos;s fine. We received your review either way.
          </p>
        )}
        <Link href={REVIEWS_PATH} className="inline-block mt-8 text-primary font-medium hover:underline">
          Read other travellers&apos; stories →
        </Link>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-12 max-w-lg">
      <h1 className="text-3xl font-bold tracking-tight mb-2">Share Your Experience</h1>
      <p className="text-muted-foreground mb-8">
        Travelled with {brandName}? Tell future travellers about your journey. Reviews are checked by our
        team before they appear on the site.
      </p>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* Rating */}
        <fieldset className="space-y-1">
          <legend className="text-sm font-medium mb-1">Your rating *</legend>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating out of 5" onMouseLeave={() => setHoverRating(0)}>
            {[1, 2, 3, 4, 5].map((n) => {
              const active = n <= (hoverRating || rating);
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""} — ${RATING_LABELS[n]}`}
                  className="p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onMouseEnter={() => setHoverRating(n)}
                  onClick={() => form.setValue("rating", n, { shouldValidate: true })}
                >
                  <Star className={`h-7 w-7 transition-colors ${active ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />
                </button>
              );
            })}
            <span className="ml-2 text-sm text-muted-foreground">{RATING_LABELS[hoverRating || rating]}</span>
          </div>
          <FieldError error={errors.rating} />
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label htmlFor="r-name">Your name *</Label>
            <Input id="r-name" autoComplete="name" maxLength={TESTIMONIAL_LIMITS.name} {...form.register("name")} />
            <FieldError error={errors.name} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="r-location">Where are you from?</Label>
            <Input id="r-location" placeholder="e.g. London, UK" maxLength={TESTIMONIAL_LIMITS.location} {...form.register("location")} />
            <FieldError error={errors.location} />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="r-email">Email *</Label>
          <Input id="r-email" type="email" autoComplete="email" {...form.register("email")} />
          <p className="text-xs text-muted-foreground">Never shown publicly. Use the email you booked with to get a verified badge.</p>
          <FieldError error={errors.email} />
        </div>

        <div className="space-y-1">
          <Label htmlFor="r-package">Which trip?</Label>
          <NativeSelect id="r-package" {...form.register("packageId")}>
            <option value="">— Choose a package (optional) —</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-1">
          <Label htmlFor="r-content">Your review *</Label>
          <Textarea id="r-content" rows={6} maxLength={TESTIMONIAL_LIMITS.content} {...form.register("content")} />
          <div className="flex justify-between gap-2">
            <FieldError error={errors.content} />
            <span className="ml-auto text-xs text-muted-foreground">{contentLength}/{TESTIMONIAL_LIMITS.content}</span>
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="r-ref">Booking reference (optional)</Label>
          <Input id="r-ref" className="uppercase" autoComplete="off" maxLength={TESTIMONIAL_LIMITS.bookingRef} {...form.register("bookingRef")} />
          <p className="text-xs text-muted-foreground">Found on your booking confirmation email. It marks your review as a verified trip.</p>
          <FieldError error={errors.bookingRef} />
        </div>

        {/* Honeypot: invisible to people; bots that fill every field get silently dropped. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="r-website">Website</label>
          <input id="r-website" type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </div>

        <div className="space-y-1">
          <div className="flex items-start gap-2">
            <Checkbox
              id="r-consent"
              className="mt-0.5"
              checked={consent}
              onCheckedChange={(v) => form.setValue("consent", !!v, { shouldValidate: form.formState.isSubmitted })}
            />
            <label htmlFor="r-consent" className="text-sm cursor-pointer">
              I agree that {brandName} may publish my review with my name and location on its website.
            </label>
          </div>
          <FieldError error={errors.consent} />
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Sending…" : "Submit review"}
        </Button>
      </form>
    </main>
  );
}
