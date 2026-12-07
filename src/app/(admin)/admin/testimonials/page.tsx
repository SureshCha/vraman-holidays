import { connection } from "next/server";
import { notFound } from "next/navigation";
import { requireEditor } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { TestimonialsClient, type TestimonialRow } from "./TestimonialsClient";

export default async function TestimonialsPage() {
  await connection();
  if (!(await requireEditor())) notFound();

  const [testimonials, packages, settings] = await Promise.all([
    db.testimonial.findMany({
      // ContentStatus enum order is DRAFT → PUBLISHED → ARCHIVED, so reviews
      // waiting for approval (DRAFT) are listed first.
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: { package: { select: { title: true } } },
    }),
    db.package.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, status: true } }),
    getSettings(),
  ]);

  const rows: TestimonialRow[] = testimonials.map((t) => ({
    id: t.id,
    name: t.name,
    location: t.location ?? "",
    rating: t.rating,
    content: t.content,
    imageUrl: t.imageUrl ?? "",
    status: t.status,
    featured: t.featured,
    source: t.source,
    email: t.email ?? "",
    verified: t.bookingId !== null,
    packageId: t.packageId ?? "",
    packageTitle: t.package?.title ?? "",
    createdAt: t.createdAt.toISOString(),
  }));

  const pendingCount = rows.filter((r) => r.status === "DRAFT").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Testimonials</h1>
        <p className="text-muted-foreground text-sm">
          Add, edit and approve reviews. Customer reviews arrive as <strong>Draft</strong> and go live once you set
          them to <strong>Published</strong>. Tick ★ to feature a review first on the homepage.
          {pendingCount > 0 && ` ${pendingCount} waiting for approval.`}
        </p>
        {!settings.featureFlags.enableTestimonials && (
          <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Testimonials are switched off in Settings → Features, so they are hidden on the public site.
          </p>
        )}
      </div>
      <TestimonialsClient
        testimonials={rows}
        packages={packages.map((p) => ({
          id: p.id,
          title: p.status === "PUBLISHED" ? p.title : `${p.title} (${p.status.toLowerCase()})`,
        }))}
      />
    </div>
  );
}
