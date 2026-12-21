import { describe, expect, it } from "vitest";
import {
  shortcutPageFromPath,
  shortcutsForPage,
} from "@/lib/keyboard/shortcuts";

describe("shortcutPageFromPath", () => {
  it("maps the public list, song pages, and editor", () => {
    expect(shortcutPageFromPath("/")).toBe("list");
    expect(shortcutPageFromPath("/songs/nine-to-five")).toBe("song");
    expect(shortcutPageFromPath("/editor")).toBe("editor");
    expect(shortcutPageFromPath("/editor/login")).toBe("other");
  });
});

describe("shortcutsForPage", () => {
  it("keeps edit on the editor and help everywhere", () => {
    expect(shortcutsForPage("editor").some((item) => item.label === "Edit Chart")).toBe(
      true,
    );
    expect(shortcutsForPage("song").some((item) => item.label === "Edit Chart")).toBe(
      false,
    );
    expect(
      shortcutsForPage("list").some((item) => item.label === "Keyboard Shortcuts"),
    ).toBe(true);
  });
});
