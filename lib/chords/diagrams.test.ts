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

const OPEN_STRINGS = [4, 9, 2, 7, 11, 4];
const ROOTS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const CHORD_TONES: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
};

/** Intervals above the root that a voicing sounds. */
function soundedIntervals(chord: string, rootIndex: number): number[][] {
  return lookupGuitarVoicings(chord).map((voicing) => [
    ...new Set(
      voicing.frets.flatMap((fret, string) =>
        fret < 0 ? [] : [(OPEN_STRINGS[string] + fret - rootIndex + 12) % 12],
      ),
    ),
  ]);
}

describe("voicing notes", () => {
  it.each(Object.keys(CHORD_TONES))(
    'sounds only chord tones for "%s" chords in every form',
    (suffix) => {
      const tones = CHORD_TONES[suffix];
      ROOTS.forEach((root, rootIndex) => {
        const chord = `${root}${suffix}`;
        const voicings = soundedIntervals(chord, rootIndex);
        expect(voicings.length, chord).toBeGreaterThan(0);
        for (const intervals of voicings) {
          expect(
            intervals.filter((interval) => !tones.includes(interval)),
            chord,
          ).toEqual([]);
          // The fifth may be left out. Every other tone has to sound.
          expect(
            tones.filter(
              (tone) => tone !== 7 && !intervals.includes(tone),
            ),
            chord,
          ).toEqual([]);
        }
      });
    },
  );

  it("reads M7 and ma7 as major, and Mi7 as minor", () => {
    for (const chord of ["CM7", "Cma7", "CΔ7"]) {
      for (const intervals of soundedIntervals(chord, 0)) {
        expect(intervals, chord).toContain(4);
        expect(intervals, chord).not.toContain(3);
      }
    }
    for (const chord of ["CMi7", "CMin7"]) {
      for (const intervals of soundedIntervals(chord, 0)) {
        expect(intervals, chord).toContain(3);
        expect(intervals, chord).not.toContain(4);
      }
    }
  });

  it("keeps every voicing within a 3-fret span and at most 4 fingers above a barre", () => {
    for (const suffix of Object.keys(CHORD_TONES)) {
      for (const root of ROOTS) {
        const chord = `${root}${suffix}`;
        for (const voicing of lookupGuitarVoicings(chord)) {
          const pressed = voicing.frets.filter((fret) => fret > 0);
          if (pressed.length > 0) {
            expect(
              Math.max(...pressed) - Math.min(...pressed),
              `${chord} (${voicing.form})`,
            ).toBeLessThanOrEqual(3);
          }
          if (voicing.barre) {
            const aboveBarre = voicing.frets.filter(
              (fret) => fret > voicing.barre!.fret,
            ).length;
            expect(
              aboveBarre,
              `${chord} (${voicing.form})`,
            ).toBeLessThanOrEqual(3);
          }
        }
      }
    }
  });

  it("finds chords inside a parenthesized aside", () => {
    expect(
      collectUniqueChords([
        { lines: ["Gbmaj7 (Fm7 Ebm7)  (x2)", "(Ab7 Db)"] },
      ]),
    ).toEqual(["Gbmaj7", "Fm7", "Ebm7", "Ab7", "Db"]);
  });
});
