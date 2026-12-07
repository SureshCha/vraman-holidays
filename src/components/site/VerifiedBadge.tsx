import { BadgeCheck } from "lucide-react";

/** "Verified traveller" mark for reviews matched to a real booking.
 *  `compact` shows the icon only (label stays available to screen readers). */
export function VerifiedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span title="Verified traveller" className="inline-flex shrink-0 items-center gap-1 text-xs font-normal text-primary">
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
      <span className={compact ? "sr-only" : undefined}>Verified traveller</span>
    </span>
  );
}
