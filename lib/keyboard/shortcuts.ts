export type ShortcutPage = "list" | "song" | "editor" | "other";

export type ShortcutItem = {
  keys: string[];
  label: string;
};

export function shortcutPageFromPath(pathname: string): ShortcutPage {
  if (pathname === "/") {
    return "list";
  }
  if (pathname.startsWith("/songs/")) {
    return "song";
  }
  if (pathname === "/editor") {
    return "editor";
  }
  return "other";
}

const THEME_AND_HELP: ShortcutItem[] = [
  { keys: ["D"], label: "Cycle Theme" },
  { keys: ["?"], label: "Keyboard Shortcuts" },
];

export function shortcutsForPage(page: ShortcutPage): ShortcutItem[] {
  switch (page) {
    case "list":
      return [
        { keys: ["/"], label: "Search" },
        { keys: ["⌘", "K"], label: "Search" },
        ...THEME_AND_HELP,
      ];
    case "song":
      return [
        { keys: ["["], label: "Previous Song" },
        { keys: ["]"], label: "Next Song" },
        { keys: ["-"], label: "Transpose Down" },
        { keys: ["="], label: "Transpose Up" },
        { keys: ["R"], label: "Reset to Original Key" },
        { keys: ["0"], label: "Fit Chart" },
        { keys: ["/"], label: "Search" },
        ...THEME_AND_HELP,
      ];
    case "editor":
      return [
        { keys: ["E"], label: "Edit Chart" },
        { keys: ["/"], label: "Search" },
        { keys: ["⌘", "K"], label: "Search" },
        { keys: ["["], label: "Previous Song" },
        { keys: ["]"], label: "Next Song" },
        { keys: ["-"], label: "Transpose Down" },
        { keys: ["="], label: "Transpose Up" },
        { keys: ["R"], label: "Reset to Original Key" },
        { keys: ["F"], label: "Favorite" },
        { keys: ["N"], label: "New Song" },
        { keys: ["I"], label: "Import Chart" },
        { keys: ["0"], label: "Fit Chart" },
        ...THEME_AND_HELP,
      ];
    case "other":
      return THEME_AND_HELP;
    default: {
      const exhaustive: never = page;
      return exhaustive;
    }
  }
}
