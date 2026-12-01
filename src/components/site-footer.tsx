"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { TrailsniffMark } from "@/components/trailsniff-mark";

const pageLinks = [{ label: "Receipts", href: "/receipts" }];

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
function SiteFooterBar({
  pathname,
  copyright,
}: Readonly<{
  pathname: string;
  copyright: ReactNode;
}>) {
  const links = pathname === "/" ? [...pageLinks, ...landingLinks] : pageLinks;

  return (
    <footer className="border-t-2 border-border bg-(--foot-bg) text-(--foot-fg)">
      <div className="mx-auto flex max-w-295 flex-col gap-3 px-5.5 py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-baseline gap-3">
          <TrailsniffMark className="font-serif text-sm font-semibold" />
          <p className="min-w-0 text-sm leading-5">
            <span className="font-serif font-semibold text-[#f6f4ee]">
              PriceTrail.{" "}
            </span>
            Not affiliated with OpenAI, Anthropic, or Google. Each Lab sets the
            price.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <nav
            aria-label="Footer"
            className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs"
          >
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
          {copyright}
        </div>
      </div>
    </footer>
  );
}

export function SiteFooter({ copyright }: Readonly<{ copyright: ReactNode }>) {
  const pathname = usePathname() ?? "";
  return <SiteFooterBar pathname={pathname} copyright={copyright} />;
}

export function SiteFooterFallback({
  copyright,
}: Readonly<{ copyright: ReactNode }>) {
  return <SiteFooterBar pathname="" copyright={copyright} />;
}
