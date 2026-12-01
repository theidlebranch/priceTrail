const LEGEND = [
  {
    label: "Read held",
    title: "The file parsed and counts were stored.",
    className: "bg-status-ok",
  },
  {
    label: "Parse failed",
    title: "The response could not be read. Nothing was stored.",
    className: "bg-status-warning",
  },
  {
    label: "Download failed",
    title: "The URL did not return a page. Nothing was stored.",
    className: "bg-status-error",
  },
  {
    label: "No read",
    title: "This slot has no read. A new source fills in from the right.",
    className: "bg-border",
  },
] as const;

/** Witness and model-list check strips use read held, not unchanged. */
export function WitnessStripLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2">
      {LEGEND.map((item) => (
        <li key={item.label} title={item.title} className="flex items-center gap-1.5 text-muted-foreground">
          <span className={`size-2.5 shrink-0 rounded-sm ${item.className}`} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}