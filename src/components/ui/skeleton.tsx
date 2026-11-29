import { cn } from "@/lib/utils";

/**
 * A still block that stands in for text or a control while a page waits.
 * No pulse and no spinner — the layout should already match the real page.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-secondary", className)} aria-hidden="true" />;
}
