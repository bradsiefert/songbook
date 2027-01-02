import { describe, expect, it } from "vitest";
import { BUNDLED_SONGS } from "@/content/songs";
import { isChordLine, parseChord, tokenizeLine } from "@/lib/chords/parse";
import { transposeKeyName } from "@/lib/chords/keys";
import {
  keySemitoneDelta,
  transposeChordLine,
  transposeChordToken,
  transposeLines,
} from "@/lib/chords/transpose";

describe("parseChord", () => {
  it("parses roots, qualities, and slash bass notes", () => {
    expect(parseChord("C")).toMatchObject({
      root: "C",
      quality: "",
      bass: null,
    });
    expect(parseChord("Am7")).toMatchObject({
      root: "A",
      quality: "m7",
      bass: null,
    });
    expect(parseChord("Fmaj7")).toMatchObject({ root: "F", quality: "maj7" });
    expect(parseChord("G/B")).toMatchObject({ root: "G", bass: "B" });
    expect(parseChord("D/F#")).toMatchObject({
      root: "D",
      bass: "F",
      bassAccidental: "#",
    });
    expect(parseChord("F/G")).toMatchObject({ root: "F", bass: "G" });
    expect(parseChord("Bm7b5")).toMatchObject({ root: "B", quality: "m7b5" });
    expect(parseChord("C6/9")).toMatchObject({
      root: "C",
      quality: "6/9",
      bass: null,
    });
    expect(parseChord("C7#9")).toMatchObject({ root: "C", quality: "7#9" });
    expect(parseChord("Cadd9")).toMatchObject({ quality: "add9" });
    expect(parseChord("Csus4")).toMatchObject({ quality: "sus4" });
    expect(parseChord("Cm(add4)")).toMatchObject({
      root: "C",
      quality: "m(add4)",
    });
    expect(parseChord("C7b9/G")).toMatchObject({ quality: "7b9", bass: "G" });
    expect(parseChord("Bb7sus")).toMatchObject({
      root: "B",
      rootAccidental: "b",
      quality: "7sus",
    });
    expect(parseChord("Ebsus")).toMatchObject({
      root: "E",
      rootAccidental: "b",
      quality: "sus",
    });
    expect(parseChord("Bbadd9")).toMatchObject({ quality: "add9" });
    expect(parseChord("F#/D#")).toMatchObject({
      root: "F",
      rootAccidental: "#",
      bass: "D",
      bassAccidental: "#",
    });
    expect(parseChord("G/C#")).toMatchObject({
      root: "G",
      bass: "C",
      bassAccidental: "#",
    });
    expect(parseChord("Cdim")).toMatchObject({ quality: "dim" });
    expect(parseChord("Caug")).toMatchObject({ quality: "aug" });
    expect(parseChord("Bb13")).toMatchObject({
      root: "B",
      rootAccidental: "b",
      quality: "13",
    });
  });

  it("rejects lyric words", () => {
    expect(parseChord("This")).toBeNull();
    expect(parseChord("Pages")).toBeNull();
    expect(parseChord("alignment")).toBeNull();
  });
});

describe("isChordLine", () => {
  it("detects chord rows and leaves lyric rows alone", () => {
    expect(isChordLine("C                 G/B       Am7")).toBe(true);
    expect(isChordLine("Fmaj7        G7          C")).toBe(true);
    expect(isChordLine("This is a test of native Pages")).toBe(false);
    expect(isChordLine("Chord alignment over lyrics")).toBe(false);
    expect(isChordLine("  F   C   F   C   (x2)")).toBe(true);
    expect(isChordLine("Take me home, (down) country roads")).toBe(false);
    expect(isChordLine("(new key: E)")).toBe(false);
  });
});

describe("transposeChordToken", () => {
  it("transposes slash chords and preserves extensions", () => {
    expect(transposeChordToken("G/B", 2, "sharp")).toBe("A/C#");
    expect(transposeChordToken("D/F#", 1, "sharp")).toBe("D#/G");
    expect(transposeChordToken("F/G", 2, "sharp")).toBe("G/A");
    expect(transposeChordToken("Am7", 2, "sharp")).toBe("Bm7");
    expect(transposeChordToken("Fmaj7", 2, "sharp")).toBe("Gmaj7");
    expect(transposeChordToken("Bm7b5", 1, "sharp")).toBe("Cm7b5");
    expect(transposeChordToken("C6/9", 2, "sharp")).toBe("D6/9");
    expect(transposeChordToken("C7#9", 1, "flat")).toBe("Db7#9");
    expect(transposeChordToken("Cadd9", 5, "flat")).toBe("Fadd9");
    expect(transposeChordToken("Csus4", -1, "sharp")).toBe("Bsus4");
    expect(transposeChordToken("N.C.", 3, "sharp")).toBe("N.C.");
  });
});

describe("transposeChordLine", () => {
  it("keeps lyric lines unchanged", () => {
    expect(
      transposeChordLine("This is a test of native Pages", 2, "sharp"),
    ).toBe("This is a test of native Pages");
  });

  it("preserves chord start columns when widths stay compatible", () => {
    const line = "C                 G/B       Am7";
    const transposed = transposeChordLine(line, 2, "sharp");
    expect(transposed.startsWith("D")).toBe(true);
    expect(transposed.indexOf("A/C#")).toBe(line.indexOf("G/B"));
    expect(transposed.indexOf("Bm7")).toBe(line.indexOf("Am7"));
  });

  it("keeps a space when a longer chord reaches the next chord", () => {
    expect(transposeChordLine("B7 C#m", 2, "sharp")).toBe("C#7 D#m");
  });

  it("does not shift later chords left when a chord shrinks", () => {
    const line = "C#                F#m";
    const transposed = transposeChordLine(line, 1, "flat");
    expect(transposed.indexOf("Gm")).toBe(line.indexOf("F#m"));
  });
});

describe("keys", () => {
  it("updates key names with sensible spelling", () => {
    expect(transposeKeyName("C", 2, "auto")).toBe("D");
    expect(transposeKeyName("C", 1, "sharp")).toBe("C#");
    expect(transposeKeyName("C", 1, "flat")).toBe("Db");
    expect(transposeKeyName("G", 1, "auto")).toBe("Ab");
    expect(transposeKeyName("F", 1, "auto")).toBe("Gb");
    expect(transposeKeyName("Am", 2, "auto")).toBe("Bm");
    expect(keySemitoneDelta("C", "D")).toBe(2);
  });
});

const FAMILY_CHART_IDS = [
  "nine-to-five",
  "another-day-of-sun",
  "biscuits",
  "if-we-were-vampires",
  "someone-in-the-crowd",
  "country-roads",
];

describe("family charts", () => {
  it("transposes chord symbols and leaves lyric lines in place", () => {
    for (const chart of BUNDLED_SONGS.filter((song) =>
      FAMILY_CHART_IDS.includes(song.id),
    )) {
      for (const section of chart.sections) {
        for (const line of section.lines) {
          const transposed = transposeChordLine(line, 2, "sharp");
          if (!isChordLine(line)) {
            expect(transposed, `${chart.title}: ${line}`).toBe(line);
            continue;
          }

          const tokens = tokenizeLine(line);
          const nextTokens = tokenizeLine(transposed);
          expect(nextTokens, `${chart.title}: ${line}`).toHaveLength(
            tokens.length,
          );
          for (const [index, token] of tokens.entries()) {
            if (/^[A-G][#b]?/.test(token.text)) {
              expect(
                parseChord(token.text),
                `${chart.title}: ${token.text}`,
              ).not.toBeNull();
            }
            const parsed = parseChord(token.text);
            if (!parsed) {
              expect(nextTokens[index]?.text).toBe(token.text);
              continue;
            }
            expect(parseChord(nextTokens[index]?.text ?? "")).not.toBeNull();
          }
        }
      }
    }
  });
});

describe("transposeLines", () => {
  it("transposes every chord line in a chart block", () => {
    const lines = [
      "C                 G/B       Am7",
      "This is a test of native Pages",
      "Fmaj7        G7          C",
      "Chord alignment over lyrics",
    ];
    expect(transposeLines(lines, 2, "sharp")).toEqual([
      "D                 A/C#      Bm7",
      "This is a test of native Pages",
      "Gmaj7        A7          D",
      "Chord alignment over lyrics",
    ]);
  });
});

describe("parenthesized chords", () => {
  it("transposes chords inside a parenthesized aside", () => {
    expect(transposeChordLine("C (G) Am", 2, "sharp")).toBe("D (A) Bm");
    expect(transposeChordLine("Gbmaj7 (Fm7 Ebm7)", 1, "sharp")).toBe(
      "Gmaj7  (F#m7 Em7)",
    );
    expect(transposeChordLine("(Fm7 Ebm7)", 1, "sharp")).toBe("(F#m7 Em7)");
  });

  it("leaves other asides as written", () => {
    expect(transposeChordLine("C  G  (x2)", 2, "sharp")).toBe("D  A  (x2)");
    expect(transposeChordLine("C  G  (A cappella)", 2, "sharp")).toBe(
      "D  A  (A cappella)",
    );
    expect(transposeChordLine("(fade)", 2, "sharp")).toBe("(fade)");
    expect(transposeChordLine("(x)", 2, "sharp")).toBe("(x)");
  });
});
