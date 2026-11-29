import { cn } from "@/lib/utils";

/**
 * The beagle in the bar, the sidebar, and the footer. Give it the same
 * font size as the word beside it. The height then matches those letters.
 * The tab uses the standing still in public/mark/east.png.
 */
export function TrailsniffMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("trailsniff-mark inline-block shrink-0", className)}
    />
  );
}
