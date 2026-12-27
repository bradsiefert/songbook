import { describe, expect, it } from "vitest";
import { startingKeyLabel, transposeKeyName } from "@/lib/chords/keys";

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

describe("transposeKeyName", () => {
  it("names minor keys the way they are normally written", () => {
    expect(transposeKeyName("Em", 2, "auto")).toBe("F#m");
    expect(transposeKeyName("Bm", 2, "auto")).toBe("C#m");
    expect(transposeKeyName("Am", -1, "auto")).toBe("G#m");
    expect(transposeKeyName("Am", 1, "auto")).toBe("Bbm");
    expect(transposeKeyName("Dm", 1, "auto")).toBe("Ebm");
  });

  it("keeps flat names for major keys", () => {
    expect(transposeKeyName("C", 1, "auto")).toBe("Db");
    expect(transposeKeyName("F", 1, "auto")).toBe("Gb");
    expect(transposeKeyName("G", 1, "auto")).toBe("Ab");
  });
});
