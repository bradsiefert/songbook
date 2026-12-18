import { describe, expect, it } from "vitest";
import { expandInlineChords, parseChartText } from "@/lib/import/chart-text";

const SAMPLE = `Country Roads
Key: G
Time: 4/4
Tempo: 82

[Verse 1]
G                D
Almost heaven, West Virginia
Em               C
Blue Ridge Mountains
`;

describe("parseChartText", () => {
  it("reads title, key, tempo, and sections from a plain chart", () => {
    const result = parseChartText(SAMPLE);
    expect(result.draft.title).toBe("Country Roads");
    expect(result.draft.key).toBe("G");
    expect(result.draft.timeSignature).toBe("4/4");
    expect(result.draft.bpm).toBe("82");
    expect(result.draft.sections.map((section) => section.label)).toEqual([
      "[Verse 1]",
    ]);
    expect(result.draft.sections[0]?.lines[0]).toContain("G");
    expect(result.warnings).toEqual([]);
  });

  it("warns when no key or chord lines are present", () => {
    const result = parseChartText("Just some words\nwith no chords at all");
    expect(result.draft.key).toBe("C");
    expect(result.warnings.some((warning) => warning.includes("No key"))).toBe(
      true,
    );
    expect(
      result.warnings.some((warning) => warning.includes("chord lines")),
    ).toBe(true);
  });
});

describe("expandInlineChords", () => {
  it("turns bracket chords into a chord line above the lyric", () => {
    expect(expandInlineChords("[G]Amazing [C]grace")).toEqual([
      "G       C",
      "Amazing grace",
    ]);
  });

  it("keeps a chord-only bracket line on one line", () => {
    expect(expandInlineChords("[G] [C] [D]")).toEqual(["G C D"]);
  });
});
