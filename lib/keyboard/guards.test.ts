import { describe, expect, it } from "vitest";
import { isHelpKey } from "@/lib/keyboard/guards";

describe("isHelpKey", () => {
  it("matches ? and Shift+/", () => {
    expect(isHelpKey({ key: "?", shiftKey: true } as KeyboardEvent)).toBe(true);
    expect(isHelpKey({ key: "/", shiftKey: true } as KeyboardEvent)).toBe(true);
    expect(isHelpKey({ key: "/", shiftKey: false } as KeyboardEvent)).toBe(
      false,
    );
  });
});
