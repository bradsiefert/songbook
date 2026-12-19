"use client";

import { LucideProvider } from "lucide-react";
import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

export const THEME_OPTIONS = ["light", "dark", "dark-page"] as const;
export type ThemeOption = (typeof THEME_OPTIONS)[number];
export const DEFAULT_THEME: ThemeOption = "dark";

function isThemeOption(value: string | undefined): value is ThemeOption {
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

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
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

      if (isTypingTarget(event.target)) {
        return;
      }

      const current = isThemeOption(theme) ? theme : DEFAULT_THEME;
      const index = THEME_OPTIONS.indexOf(current);
      setTheme(THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length]);
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [setTheme, theme]);

  return null;
}

export { ThemeProvider };
