import { io } from "next/cache";

const className = "font-mono text-xs opacity-80";

/**
 * The copyright year changes over time, so it cannot live in the static
 * shell. io() suspends during prerender; the footer Suspense fallback
 * shows SiteFooterCopyrightFallback until this resolves.
 */
export async function SiteFooterCopyright() {
  await io();
  const year = new Date().getFullYear();
  return <span className={className}>© {year} PriceTrail</span>;
}

export function SiteFooterCopyrightFallback() {
  return <span className={className}>© PriceTrail</span>;
}