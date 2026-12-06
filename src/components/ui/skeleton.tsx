import { cn } from "@/lib/utils";

/**
 * A still block that stands in for text or a control while a page waits.
 * No pulse and no spinner — the layout should already match the real page.
 *
 * Use as="span" when the bar sits inside a <p> or a <span>. A div there
 * is invalid HTML, and React warns while the fallback is on screen.
 */
export function Skeleton({
  className,
  as: Tag = "div",
}: {
  className?: string;
  as?: "div" | "span";
}) {
  return <Tag className={cn("bg-secondary", className)} aria-hidden="true" />;
}
