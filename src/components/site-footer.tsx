"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const pageLinks = [
  { label: "Receipts", href: "/receipts" },
  { label: "How it works", href: "/docs" },
];

const landingLinks = [{ label: "Honest by design", href: "#honest" }];

/**
 * Receipts and How it works are their own pages, so they stay on every
 * route. Honest by design is a section of the landing page, so it only
 * shows there and scrolls that page.
 *
 * The path is request data. The fallback passes an empty path, so the
 * static shell shows Receipts and How it works until the real path
 * streams in. Honest by design appears only on the landing page.
 */
function SiteFooterBar({ pathname }: { pathname: string }) {
  const links = pathname === "/" ? [...pageLinks, ...landingLinks] : pageLinks;

  return (
    <footer className="border-t-2 border-border bg-[var(--foot-bg)] text-[var(--foot-fg)]">
      <div className="mx-auto max-w-[1180px] px-[22px] py-8">
        <div className="flex flex-col items-start justify-between gap-5 border-b border-[color-mix(in_srgb,var(--foot-fg)_25%,transparent)] pb-6 md:flex-row md:items-center">
          <div className="flex max-w-2xl items-start gap-4">
            <FooterMark className="mt-0.5 h-12 w-12 shrink-0" />
            <div className="space-y-2">
              <span className="font-serif text-lg font-semibold tracking-tight text-[#f6f4ee]">
                PriceTrail
              </span>
              <p className="text-sm leading-6">
                PriceTrail is an independent project and is not affiliated with OpenAI, Anthropic, or
                Google. Each Lab is authoritative for billing. Source copies are archived with the
                Internet Archive where possible.
              </p>
            </div>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="underline decoration-[color-mix(in_srgb,var(--foot-fg)_40%,transparent)] underline-offset-4 hover:text-[#f6f4ee]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="pt-4 font-mono text-xs opacity-80">
          <span>© 2026 PriceTrail</span>
        </div>
      </div>
    </footer>
  );
}

function FooterMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width={48}
      height={48}
      className={cn(className, "[image-rendering:pixelated]")}
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <rect width="16" height="16" fill="#f6f4ee" />
      <rect x="3" y="4" width="10" height="8" fill="#d99554" stroke="#191a20" />
      <rect x="4" y="5" width="3" height="3" fill="#5d3f2e" />
      <rect x="9" y="6" width="2" height="2" fill="#4f78c4" />
    </svg>
  );
}

export function SiteFooter() {
  const pathname = usePathname() ?? "";
  return <SiteFooterBar pathname={pathname} />;
}

export function SiteFooterFallback() {
  return <SiteFooterBar pathname="" />;
}
