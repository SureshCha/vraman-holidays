import { SmartMedia } from "./SmartMedia";

/** Reviewer photo, or two-letter initials on the brand gradient when there is none. */
export function TestimonialAvatar({
  name,
  imageUrl,
  size = 48,
}: {
  name: string;
  imageUrl?: string | null;
  size?: number;
}) {
  const style = { width: size, height: size };

  if (imageUrl) {
    return (
      <div className="relative shrink-0 rounded-full overflow-hidden ring-2 ring-primary/20" style={style}>
        <SmartMedia src={imageUrl} alt={name} fill className="absolute inset-0 h-full w-full object-cover" sizes={`${size}px`} />
      </div>
    );
  }

  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      className="shrink-0 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-sm ring-2 ring-primary/20"
      style={style}
    >
      {initials}
    </div>
  );
}
