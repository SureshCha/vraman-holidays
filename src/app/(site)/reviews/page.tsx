import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { WRITE_REVIEW_PATH } from "@/lib/testimonials";
import { getPublicTestimonials } from "@/lib/testimonials-data";
import { TestimonialAvatar } from "@/components/site/TestimonialAvatar";
import { VerifiedBadge } from "@/components/site/VerifiedBadge";
import { Star, Quote, ArrowRight } from "lucide-react";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: `Stories from the Journey | ${settings.brand.name}`,
    description:
      "Real stories from travellers who explored Nepal and beyond with Vraman Holidays — reviews, ratings, and memories worth sharing.",
  };
}

export default async function ReviewsPage() {
  // The /reviews layout already 404s when testimonials are switched off.
  const [settings, testimonials] = await Promise.all([getSettings(), getPublicTestimonials()]);

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-accent/[0.06] to-background py-24 sm:py-28">
        <div className="container relative mx-auto px-4 text-center max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent mb-5">
            Reviews &amp; Testimonials
          </p>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-balance">
            Stories from the Journey
          </h1>
          <div className="mx-auto mt-6 h-px w-16 bg-accent/60" />
          <p className="text-base sm:text-lg text-muted-foreground mt-6 leading-relaxed">
            Every journey leaves a story. These are the words, smiles, and memories our travellers
            carried home from Nepal and beyond with {settings.brand.name}.
          </p>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container mx-auto px-4 py-20">
        {testimonials.length === 0 ? (
          <p className="text-center text-muted-foreground">Stories coming soon.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {testimonials.map((t) => (
              <figure
                key={t.id}
                className="relative rounded-2xl border bg-card p-7 flex flex-col transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
              >
                <Quote className="h-8 w-8 text-accent/30 shrink-0" />
                <div className="flex items-center gap-1 mt-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${i < t.rating ? "fill-accent text-accent" : "text-muted-foreground/30"}`}
                    />
                  ))}
                </div>
                <blockquote className="text-sm text-muted-foreground leading-relaxed mt-4 flex-1">
                  &ldquo;{t.content}&rdquo;
                </blockquote>
                <figcaption className="flex items-center gap-3 mt-6 pt-5 border-t">
                  <TestimonialAvatar name={t.name} imageUrl={t.imageUrl} size={44} />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm flex items-center gap-1.5">
                      {t.name}
                      {t.verified && <VerifiedBadge />}
                    </p>
                    {t.location && <p className="text-xs text-muted-foreground">{t.location}</p>}
                    {t.package && (
                      <Link href={`/packages/${t.package.slug}`} className="text-xs text-primary hover:underline">
                        {t.package.title}
                      </Link>
                    )}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        {/* CTA */}
        <div className="text-center mt-16 max-w-xl mx-auto">
          <h2 className="text-2xl font-semibold tracking-tight">Travelled with us?</h2>
          <p className="text-muted-foreground mt-3 mb-6">
            We&apos;d love to hear your story — and share it with future travellers.
          </p>
          <Link
            href={WRITE_REVIEW_PATH}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-primary-foreground font-medium shadow-sm hover:bg-primary/90 hover:shadow-md transition-all"
          >
            Share your experience
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
