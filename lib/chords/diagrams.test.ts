import { describe, expect, it } from "vitest";
import {
  collectUniqueChords,
  lookupGuitarVoicing,
  lookupGuitarVoicings,
} from "@/lib/chords/diagrams";

describe("collectUniqueChords", () => {
  it("lists each displayed chord once in first-seen order", () => {
    expect(
      collectUniqueChords([
        { lines: ["Em7   D  G/B", "Lyric line", "G  Em7"] },
      ]),
    ).toEqual(["Em7", "D", "G/B", "G"]);
  });
});

describe("lookupGuitarVoicing", () => {
  it("uses an open shape when one exists", () => {
    expect(lookupGuitarVoicing("C")?.frets).toEqual([-1, 3, 2, 0, 1, 0]);
  });

  it("falls back to the root chord for an unknown slash bass", () => {
    expect(lookupGuitarVoicing("G/B")?.frets).toEqual(
      lookupGuitarVoicing("G")?.frets,
    );
  });

  it("falls back to a barre shape", () => {
    expect(lookupGuitarVoicing("F#")?.barre).toBeDefined();
  });
});

describe("lookupGuitarVoicings", () => {
  it("returns multiple CAGED forms nearest-neck first", () => {
    const voicings = lookupGuitarVoicings("C");
    expect(voicings.length).toBeGreaterThan(1);
    const positions = voicings.map((voicing) =>
      Math.min(...voicing.frets.filter((fret) => fret >= 0)),
    );
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("keeps the open C shape first", () => {
    const [first] = lookupGuitarVoicings("C");
    expect(first?.frets).toEqual([-1, 3, 2, 0, 1, 0]);
    expect(first?.form).toBe("C");
  });

  it("keeps open G and E shapes first", () => {
    expect(lookupGuitarVoicings("G")[0]?.frets).toEqual([3, 2, 0, 0, 0, 3]);
    expect(lookupGuitarVoicings("E")[0]?.frets).toEqual([0, 2, 2, 1, 0, 0]);
  });

  it("labels forms on generated voicings", () => {
    const forms = new Set(
      lookupGuitarVoicings("D").map((voicing) => voicing.form),
    );
    expect(forms.has("D")).toBe(true);
    expect(forms.size).toBeGreaterThan(1);
  });
});
