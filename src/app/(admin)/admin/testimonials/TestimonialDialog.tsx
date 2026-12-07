"use client";

import { useTransition } from "react";
import Image from "next/image";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { FieldError } from "@/components/admin/FieldError";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { ContentStatus } from "@/generated/prisma/enums";
import {
  testimonialAdminSchema,
  TESTIMONIAL_LIMITS,
  type TestimonialAdminInput,
} from "@/lib/validators/testimonial";
import { upsertTestimonial } from "./actions";
import type { TestimonialRow } from "./TestimonialsClient";

const STATUS_LABEL: Record<ContentStatus, string> = {
  DRAFT: "Draft (pending)",
  PUBLISHED: "Published",
  ARCHIVED: "Archived (hidden)",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = adding a new testimonial. */
  editing: TestimonialRow | null;
  packages: { id: string; title: string }[];
}

/** Add/edit dialog. Mount with a fresh `key` per opening so the form starts from `editing`. */
export function TestimonialDialog({ open, onOpenChange, editing, packages }: Props) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<TestimonialAdminInput>({
    resolver: zodResolver(testimonialAdminSchema) as Resolver<TestimonialAdminInput>,
    defaultValues: editing
      ? {
          name: editing.name,
          location: editing.location,
          rating: editing.rating,
          content: editing.content,
          imageUrl: editing.imageUrl,
          packageId: editing.packageId,
          status: editing.status,
          featured: editing.featured,
        }
      : { name: "", location: "", rating: 5, content: "", imageUrl: "", packageId: "", status: ContentStatus.PUBLISHED, featured: false },
  });
  const { errors } = form.formState;
  const [imageUrl, featured, content] = useWatch({ control: form.control, name: ["imageUrl", "featured", "content"] });

  function onSubmit(values: TestimonialAdminInput) {
    startTransition(async () => {
      const r = await upsertTestimonial(editing?.id ?? null, values);
      if (!r.success) {
        toast.error(r.error);
        return;
      }
      onOpenChange(false);
      toast.success(editing ? "Testimonial updated" : "Testimonial added");
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit testimonial" : "Add testimonial"}</DialogTitle>
        </DialogHeader>

        {editing?.source === "CUSTOMER" && (
          <div className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground space-y-0.5">
            <p>
              Submitted by a customer{editing.email ? ` (${editing.email})` : ""}
              {editing.verified ? " — verified booking." : "."}
            </p>
            <p>You can correct typos, but keep the meaning of their words.</p>
          </div>
        )}

        <form id="testimonial-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="t-name">Name *</Label>
              <Input id="t-name" maxLength={TESTIMONIAL_LIMITS.name} placeholder="e.g. Sarah J." {...form.register("name")} />
              <FieldError error={errors.name} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="t-location">Location</Label>
              <Input id="t-location" maxLength={TESTIMONIAL_LIMITS.location} placeholder="e.g. London, UK" {...form.register("location")} />
              <FieldError error={errors.location} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="t-rating">Rating *</Label>
              <NativeSelect id="t-rating" {...form.register("rating")}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{"★".repeat(n)} ({n})</option>
                ))}
              </NativeSelect>
              <FieldError error={errors.rating} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="t-status">Status</Label>
              <NativeSelect id="t-status" {...form.register("status")}>
                {Object.values(ContentStatus).map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="t-content">Review *</Label>
            <Textarea id="t-content" rows={5} maxLength={TESTIMONIAL_LIMITS.content} {...form.register("content")} />
            <div className="flex justify-between gap-2">
              <FieldError error={errors.content} />
              <span className="ml-auto text-xs text-muted-foreground">{(content ?? "").length}/{TESTIMONIAL_LIMITS.content}</span>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="t-package">Package</Label>
            <NativeSelect id="t-package" {...form.register("packageId")}>
              <option value="">— Not linked to a package —</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </NativeSelect>
            <p className="text-xs text-muted-foreground">Linked reviews also appear on that package&apos;s page.</p>
          </div>

          <div className="space-y-1">
            <Label>Photo</Label>
            <div className="flex items-center gap-3">
              {imageUrl ? (
                <Image src={imageUrl} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <div className="h-12 w-12 rounded-full bg-muted" />
              )}
              <MediaPicker
                accept="image"
                onSelect={(url) => form.setValue("imageUrl", url)}
                trigger={<Button type="button" variant="outline" size="sm">Pick photo</Button>}
              />
              {imageUrl && (
                <Button type="button" variant="ghost" size="sm" onClick={() => form.setValue("imageUrl", "")}>
                  <X className="h-3.5 w-3.5 mr-1" />Remove
                </Button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox id="t-featured" checked={featured} onCheckedChange={(v) => form.setValue("featured", !!v)} />
            <Label htmlFor="t-featured">Feature on the homepage (shown first)</Label>
          </div>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="testimonial-form" disabled={isPending}>{isPending ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
