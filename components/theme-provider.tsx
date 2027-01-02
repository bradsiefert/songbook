"use client";

import { LucideProvider } from "lucide-react";
import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { isOverlayOpen, isTypingTarget } from "@/lib/keyboard/guards";
import { withThemeViewTransition } from "@/lib/theme/with-view-transition";

export const THEME_OPTIONS = ["light", "dark", "dark-page"] as const;
export type ThemeOption = (typeof THEME_OPTIONS)[number];
export const DEFAULT_THEME: ThemeOption = "dark";

export function isThemeOption(
  value: string | undefined,
): value is ThemeOption {
  return THEME_OPTIONS.includes(value as ThemeOption);
}

function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={DEFAULT_THEME}
      enableSystem={false}
      disableTransitionOnChange
      themes={[...THEME_OPTIONS]}
      {...props}
    >
      <ThemeHotkey />
      <ThemeMigration />
      <LucideProvider strokeWidth={1.5}>{children}</LucideProvider>
    </NextThemesProvider>
  );
}

function ThemeMigration() {
  const { theme, setTheme } = useTheme();

  React.useEffect(() => {
    if (theme && !isThemeOption(theme)) {
      setTheme(DEFAULT_THEME);
    }
  }, [setTheme, theme]);

  return null;
}

function ThemeHotkey() {
  const { theme, setTheme } = useTheme();

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key.toLowerCase() !== "d") {
        return;
      }

      if (isTypingTarget(event.target) || isOverlayOpen()) {
        return;
      }

      const current = isThemeOption(theme) ? theme : DEFAULT_THEME;
      const index = THEME_OPTIONS.indexOf(current);
      const next = THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length];
      withThemeViewTransition(() => {
        setTheme(next);
      });
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [setTheme, theme]);

  return null;
}

export { ThemeProvider };
