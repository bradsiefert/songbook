import { describe, expect, it } from "vitest";
import { startingKeyLabel } from "@/lib/chords/keys";

describe("startingKeyLabel", () => {
  it("keeps a single key", () => {
    expect(startingKeyLabel("C")).toBe("C");
    expect(startingKeyLabel("F#")).toBe("F#");
    expect(startingKeyLabel("Em")).toBe("Em");
  });

  it("lists the first key when a chart changes key", () => {
    expect(startingKeyLabel("C → Db")).toBe("C");
    expect(startingKeyLabel("B → Db")).toBe("B");
    expect(startingKeyLabel("G -> A")).toBe("G");
  });
});
