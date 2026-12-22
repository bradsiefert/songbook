"use client";

import { Moon, MoonStar, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/components/ui/menu";
import {
  DEFAULT_THEME,
  THEME_OPTIONS,
  type ThemeOption,
} from "@/components/theme-provider";
import { withThemeViewTransition } from "@/lib/theme/with-view-transition";

const THEME_LABELS: Record<ThemeOption, string> = {
  light: "Light",
  dark: "Dark",
  "dark-page": "Dark Page",
};

function isThemeOption(value: string | undefined): value is ThemeOption {
  return THEME_OPTIONS.includes(value as ThemeOption);
}

function subscribeMounted() {
  return () => {};
}

function getMountedSnapshot() {
  return true;
}

function getMountedServerSnapshot() {
  return false;
}

function ThemeIcon({ theme }: { theme: ThemeOption }) {
  switch (theme) {
    case "light":
      return <Sun />;
    case "dark":
      return <Moon />;
    case "dark-page":
      return <MoonStar />;
    default: {
      const exhaustive: never = theme;
      return exhaustive;
    }
  }
}

export function ThemeSelector({
  size = "icon-sm",
}: {
  size?: "icon" | "icon-sm";
}) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeMounted,
    getMountedSnapshot,
    getMountedServerSnapshot,
  );
  const current = mounted && isThemeOption(theme) ? theme : DEFAULT_THEME;

  return (
    <div className="theme-selector">
      <Menu>
        <MenuTrigger
          render={<Button size={size} variant="outline" aria-label="Theme" />}
        >
          <ThemeIcon theme={current} />
        </MenuTrigger>
        <MenuPopup align="end">
          <MenuRadioGroup
            value={current}
            onValueChange={(value) => {
              if (typeof value === "string" && isThemeOption(value)) {
                withThemeViewTransition(() => {
                  setTheme(value);
                });
              }
            }}
          >
            {THEME_OPTIONS.map((option) => (
              <MenuRadioItem key={option} value={option}>
                {THEME_LABELS[option]}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuPopup>
      </Menu>
    </div>
  );
}
