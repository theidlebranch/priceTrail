"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  THEME_STORAGE_KEY,
  applyDocumentTheme,
  readThemePreference,
  themeIsDark,
  type ThemePreference,
} from "@/components/theme";

const THEME_CHANGE_EVENT = "price-trail-theme-change";

type ThemeAppearance = "light" | "dark";

/**
 * The picture is chosen with CSS from the `dark` class, which the
 * before-paint script already set. That way a dark device shows the moon
 * on the first paint. This store only keeps the button name in step.
 */
function subscribe(onStoreChange: () => void) {
  const onStorage = (event: Event) => {
    if (event instanceof StorageEvent && event.key !== null && event.key !== THEME_STORAGE_KEY) {
      return;
    }
    applyDocumentTheme(readThemePreference(localStorage.getItem(THEME_STORAGE_KEY)));
    onStoreChange();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onStorage);

  let media: MediaQueryList | null = null;
  const onMedia = () => {
    if (readThemePreference(localStorage.getItem(THEME_STORAGE_KEY)) !== "system") {
      return;
    }
    applyDocumentTheme("system");
    onStoreChange();
  };
  if (typeof window.matchMedia === "function") {
    media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", onMedia);
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onStorage);
    media?.removeEventListener("change", onMedia);
  };
}

function appearanceFrom(preference: ThemePreference, prefersDark: boolean): ThemeAppearance {
  return themeIsDark(preference, prefersDark) ? "dark" : "light";
}

function getSnapshot(): ThemeAppearance {
  const preference = readThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  return appearanceFrom(preference, prefersDark);
}

function getServerSnapshot(): ThemeAppearance {
  return "light";
}

export function useThemeAppearance(): ThemeAppearance {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** One press stores light or dark. A missing choice still follows the device until then. */
export function toggleStoredTheme(): ThemeAppearance {
  const next: ThemeAppearance = document.documentElement.classList.contains("dark")
    ? "light"
    : "dark";
  localStorage.setItem(THEME_STORAGE_KEY, next);
  applyDocumentTheme(next);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  return next;
}

export function ThemeToggle() {
  const appearance = useThemeAppearance();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={appearance === "dark" ? "Theme: dark" : "Theme: light"}
      title="Switch colour mode"
      onClick={() => {
        toggleStoredTheme();
      }}
    >
      <Sun className="dark:hidden" aria-hidden="true" />
      <Moon className="hidden dark:block" aria-hidden="true" />
      <span className="font-mono text-[0.74rem]">
        {appearance === "dark" ? "light" : "dark"}
      </span>
    </Button>
  );
}
