import { Suspense, type ReactNode } from "react";
import {
  SiteFooterCopyright,
  SiteFooterCopyrightFallback,
} from "@/components/site-footer-copyright";
import { SiteFooter, SiteFooterFallback } from "@/components/site-footer";
import { SiteHeaderFallback } from "@/components/site-header";
import { SiteHeaderSlot } from "@/components/site-header-slot";

/**
 * The path and the sign-in cookie are request data. On a model URL they
 * are not known while Next.js builds the static shell, so the chrome and
 * the footer sit in Suspense. The header fallback draws both the guest
 * bar and a quiet signed-in waiting rail. A before-paint script reads
 * price-trail-signed-in (synced by the proxy) so the matching shape shows.
 * The footer fallback shows the footer bar without landing-only links.
 *
 * A signed-in visit replaces that waiting chrome with the real rail. The
 * rail is out of the page flow, and `.shell:has(.signed-rail)` adds the
 * left padding on a wide screen. The page body stays outside this
 * Suspense boundary, so a slow cookie read does not remount the page.
 *
 * The shell is at least one viewport tall. Main grows into the space
 * under the header, so a short page keeps the footer on screen. A long
 * page still grows past the viewport, and the footer stays after it.
 */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="shell flex min-h-screen flex-col">
      <Suspense fallback={<SiteHeaderFallback />}>
        <SiteHeaderSlot />
      </Suspense>
      <div className="page-column flex min-h-0 flex-1 flex-col">
        <main id="top" className="flex-1">
          {children}
        </main>
        <Suspense
          fallback={
            <SiteFooterFallback
              copyright={<SiteFooterCopyrightFallback />}
            />
          }
        >
          <SiteFooter copyright={<SiteFooterCopyright />} />
        </Suspense>
      </div>
    </div>
  );
}
