"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { format } from "date-fns";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Star, ImagePlus, Pencil, Plus, BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import {
  updateTestimonialStatus,
  updateTestimonialImage,
  toggleTestimonialFeatured,
  deleteTestimonial,
} from "./actions";
import { TestimonialDialog } from "./TestimonialDialog";
import { ContentStatus, TestimonialSource } from "@/generated/prisma/enums";

export interface TestimonialRow {
  id: string;
  name: string;
  location: string;
  rating: number;
  content: string;
  imageUrl: string;
  status: ContentStatus;
  featured: boolean;
  source: TestimonialSource;
  /** Customer submissions only; private. */
  email: string;
  /** True when linked to a real booking (set by the server, never editable). */
  verified: boolean;
  packageId: string;
  packageTitle: string;
  createdAt: string;
}

/**
 * Rows come straight from the server: every action revalidates
 * /admin/testimonials, so the page re-renders with fresh, correctly ordered data.
 */
export function TestimonialsClient({
  testimonials,
  packages,
}: {
  testimonials: TestimonialRow[];
  packages: { id: string; title: string }[];
}) {
  const [isPending, startTransition] = useTransition();
  const [dialog, setDialog] = useState<{ open: boolean; editing: TestimonialRow | null; key: number }>({
    open: false,
    editing: null,
    key: 0,
  });

  function openDialog(editing: TestimonialRow | null) {
    setDialog((d) => ({ open: true, editing, key: d.key + 1 }));
  }

  function run(action: () => Promise<{ success: boolean; error?: string }>, success: string) {
    startTransition(async () => {
      const r = await action();
      if (r.success) toast.success(success);
      else toast.error(r.error ?? "Something went wrong");
    });
  }

  const columns: ColumnDef<TestimonialRow>[] = [
    {
      accessorKey: "imageUrl",
      header: "Photo",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {row.original.imageUrl ? (
            <Image src={row.original.imageUrl} alt={row.original.name} width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
              {row.original.name[0]}
            </div>
          )}
          <MediaPicker
            accept="image"
            onSelect={(url) => run(() => updateTestimonialImage(row.original.id, url), "Photo updated")}
            trigger={
              <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="Change photo">
                <ImagePlus className="h-3 w-3" />
              </Button>
            }
          />
        </div>
      ),
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium text-sm flex items-center gap-1">
            {row.original.name}
            {row.original.verified && <BadgeCheck className="h-3.5 w-3.5 text-primary" aria-label="Verified traveller" />}
          </p>
          {row.original.location && <p className="text-xs text-muted-foreground">{row.original.location}</p>}
          {row.original.email && <p className="text-xs text-muted-foreground">{row.original.email}</p>}
        </div>
      ),
    },
    {
      accessorKey: "rating",
      header: "Rating",
      cell: ({ row }) => (
        <div className="flex" aria-label={`${row.original.rating} out of 5`}>
          {Array.from({ length: row.original.rating }).map((_, i) => (
            <Star key={i} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
          ))}
        </div>
      ),
    },
    {
      accessorKey: "content",
      header: "Review",
      cell: ({ row }) => (
        <div className="max-w-xs space-y-1">
          <p className="text-sm text-muted-foreground line-clamp-2">{row.original.content}</p>
          {row.original.packageTitle && (
            <p className="text-xs text-muted-foreground truncate">Package: {row.original.packageTitle}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <Badge variant={row.original.source === "CUSTOMER" ? "secondary" : "outline"}>
            {row.original.source === "CUSTOMER" ? "Customer" : "Staff"}
          </Badge>
          {row.original.verified && <Badge variant="default">Verified</Badge>}
        </div>
      ),
    },
    {
      accessorKey: "featured",
      header: "Featured",
      cell: ({ row }) => {
        const { id, featured } = row.original;
        return (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={isPending}
            aria-pressed={featured}
            aria-label={featured ? "Remove from featured" : "Feature on homepage"}
            title={featured ? "Featured on homepage — click to remove" : "Feature on homepage"}
            onClick={() =>
              run(() => toggleTestimonialFeatured(id, !featured), featured ? "Removed from featured" : "Featured on homepage")
            }
          >
            <Star className={`h-4 w-4 ${featured ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
          </Button>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Select
          value={row.original.status}
          onValueChange={(v) => v && run(() => updateTestimonialStatus(row.original.id, v), "Status updated")}
          disabled={isPending}
        >
          <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.values(ContentStatus).map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Submitted",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {format(new Date(row.original.createdAt), "d MMM yyyy")}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDialog(row.original)} aria-label="Edit">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" aria-label="Delete">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            }
            title={`Delete review from ${row.original.name}?`}
            onConfirm={() => run(() => deleteTestimonial(row.original.id), "Deleted")}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Button onClick={() => openDialog(null)} size="sm">
        <Plus className="h-4 w-4 mr-2" />Add testimonial
      </Button>

      <DataTable columns={columns} data={testimonials} searchKey="name" searchPlaceholder="Search by name…" />

      <TestimonialDialog
        key={dialog.key}
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        editing={dialog.editing}
        packages={packages}
      />
    </div>
  );
}
