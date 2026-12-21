import { notePitchClass } from "@/lib/chords/keys";
import {
  isChordLine,
  isSpecialChordToken,
  parseChord,
  tokenizeLine,
} from "@/lib/chords/parse";

export type CagedForm = "C" | "A" | "G" | "E" | "D";

export type GuitarVoicing = {
  frets: [number, number, number, number, number, number];
  barre?: { fret: number; from: number; to: number };
  form?: CagedForm;
};

type VoicingKind = "major" | "minor" | "dom7";

const OPEN_VOICINGS: Record<string, GuitarVoicing> = {
  C: { frets: [-1, 3, 2, 0, 1, 0], form: "C" },
  C7: { frets: [-1, 3, 2, 3, 1, 0], form: "C" },
  D: { frets: [-1, -1, 0, 2, 3, 2], form: "D" },
  D7: { frets: [-1, -1, 0, 2, 1, 2], form: "D" },
  Dm: { frets: [-1, -1, 0, 2, 3, 1], form: "D" },
  Dm7: { frets: [-1, -1, 0, 2, 1, 1], form: "D" },
  E: { frets: [0, 2, 2, 1, 0, 0], form: "E" },
  E7: { frets: [0, 2, 0, 1, 0, 0], form: "E" },
  Em: { frets: [0, 2, 2, 0, 0, 0], form: "E" },
  Em7: { frets: [0, 2, 0, 0, 0, 0], form: "E" },
  F: { frets: [1, 3, 3, 2, 1, 1], barre: { fret: 1, from: 0, to: 5 }, form: "E" },
  G: { frets: [3, 2, 0, 0, 0, 3], form: "G" },
  G7: { frets: [3, 2, 0, 0, 0, 1], form: "G" },
  A: { frets: [-1, 0, 2, 2, 2, 0], form: "A" },
  A7: { frets: [-1, 0, 2, 0, 2, 0], form: "A" },
  Am: { frets: [-1, 0, 2, 2, 1, 0], form: "A" },
  Am7: { frets: [-1, 0, 2, 0, 1, 0], form: "A" },
  B7: { frets: [-1, 2, 1, 2, 0, 2], form: "A" },
  Bm: {
    frets: [-1, 2, 4, 4, 3, 2],
    barre: { fret: 2, from: 1, to: 5 },
    form: "A",
  },
};

const CAGED_FORMS: CagedForm[] = ["C", "A", "G", "E", "D"];

function chordName(
  root: string,
  accidental: "" | "#" | "b",
  quality: string,
): string {
  return `${root}${accidental}${quality}`;
}

function rootPitchClass(root: string, accidental: "" | "#" | "b"): number {
  return notePitchClass(root, accidental);
}

function voicingKind(quality: string): VoicingKind {
  if (/^(?:m(?!aj)|min|mi|-)/i.test(quality) && !/^maj/i.test(quality)) {
    return "minor";
  }
  if (
    !/^maj/i.test(quality) &&
    (/(?:^|[^0-9])7/.test(quality) || quality === "7" || /^7/.test(quality))
  ) {
    return "dom7";
  }
  return "major";
}

type StringSpec = number | "mute";

function fretsFromRoot(
  root: number,
  specs: [StringSpec, StringSpec, StringSpec, StringSpec, StringSpec, StringSpec],
): [number, number, number, number, number, number] | null {
  const frets: number[] = [];
  for (const spec of specs) {
    if (spec === "mute") {
      frets.push(-1);
      continue;
    }
    const fret = root + spec;
    if (fret < 0) {
      return null;
    }
    frets.push(fret);
  }
  return frets as [number, number, number, number, number, number];
}

/** Root fret on a string: open pitch class → fret for target pitch. */
function rootFretOnString(openPitch: number, pitchClass: number): number {
  return (pitchClass - openPitch + 12) % 12;
}

function eForm(
  pitchClass: number,
  kind: VoicingKind,
): GuitarVoicing | null {
  const r = rootFretOnString(4, pitchClass);
  const specs: Parameters<typeof fretsFromRoot>[1] =
    kind === "minor"
      ? [0, 2, 2, 0, 0, 0]
      : kind === "dom7"
        ? [0, 2, 0, 1, 0, 0]
        : [0, 2, 2, 1, 0, 0];
  const frets = fretsFromRoot(r, specs);
  if (!frets) {
    return null;
  }
  return {
    frets,
    barre: r > 0 ? { fret: r, from: 0, to: 5 } : undefined,
    form: "E",
  };
}

function aForm(
  pitchClass: number,
  kind: VoicingKind,
): GuitarVoicing | null {
  const r = rootFretOnString(9, pitchClass);
  const specs: Parameters<typeof fretsFromRoot>[1] =
    kind === "minor"
      ? ["mute", 0, 2, 2, 1, 0]
      : kind === "dom7"
        ? ["mute", 0, 2, 0, 2, 0]
        : ["mute", 0, 2, 2, 2, 0];
  const frets = fretsFromRoot(r, specs);
  if (!frets) {
    return null;
  }
  return {
    frets,
    barre: r > 0 ? { fret: r, from: 1, to: 5 } : undefined,
    form: "A",
  };
}

function cForm(
  pitchClass: number,
  kind: VoicingKind,
): GuitarVoicing | null {
  const r = rootFretOnString(9, pitchClass);
  // Open C: [-1, 3, 2, 0, 1, 0] relative to A-root 3
  const specs: Parameters<typeof fretsFromRoot>[1] =
    kind === "minor"
      ? ["mute", 0, -1, -3, -3, -3]
      : kind === "dom7"
        ? ["mute", 0, -1, 0, -2, -3]
        : ["mute", 0, -1, -3, -2, -3];
  const frets = fretsFromRoot(r, specs);
  if (!frets) {
    return null;
  }
  return { frets, form: "C" };
}

function gForm(
  pitchClass: number,
  kind: VoicingKind,
): GuitarVoicing | null {
  const r = rootFretOnString(4, pitchClass);
  // Open G: [3, 2, 0, 0, 0, 3] relative to E-root 3
  const specs: Parameters<typeof fretsFromRoot>[1] =
    kind === "minor"
      ? [0, -1, -3, -3, -4, 0]
      : kind === "dom7"
        ? [0, -1, -3, -3, -3, -2]
        : [0, -1, -3, -3, -3, 0];
  const frets = fretsFromRoot(r, specs);
  if (!frets) {
    return null;
  }
  return { frets, form: "G" };
}

function dForm(
  pitchClass: number,
  kind: VoicingKind,
): GuitarVoicing | null {
  const r = rootFretOnString(2, pitchClass);
  // Open D: [-1, -1, 0, 2, 3, 2] relative to D-root 0
  const specs: Parameters<typeof fretsFromRoot>[1] =
    kind === "minor"
      ? ["mute", "mute", 0, 2, 3, 1]
      : kind === "dom7"
        ? ["mute", "mute", 0, 2, 1, 2]
        : ["mute", "mute", 0, 2, 3, 2];
  const frets = fretsFromRoot(r, specs);
  if (!frets) {
    return null;
  }
  return { frets, form: "D" };
}

function formVoicing(
  form: CagedForm,
  pitchClass: number,
  kind: VoicingKind,
): GuitarVoicing | null {
  switch (form) {
    case "C":
      return cForm(pitchClass, kind);
    case "A":
      return aForm(pitchClass, kind);
    case "G":
      return gForm(pitchClass, kind);
    case "E":
      return eForm(pitchClass, kind);
    case "D":
      return dForm(pitchClass, kind);
    default: {
      const _exhaustive: never = form;
      return _exhaustive;
    }
  }
}

function neckPosition(voicing: GuitarVoicing): number {
  const sounding = voicing.frets.filter((fret) => fret >= 0);
  if (sounding.length === 0) {
    return 99;
  }
  return Math.min(...sounding);
}

function fretsKey(voicing: GuitarVoicing): string {
  return voicing.frets.join(",");
}

function openLookupNames(
  root: string,
  accidental: "" | "#" | "b",
  quality: string,
  kind: VoicingKind,
): string[] {
  const exact = chordName(root, accidental, quality);
  const triad = chordName(
    root,
    accidental,
    kind === "minor" ? "m" : kind === "dom7" ? "7" : "",
  );
  return exact === triad ? [exact] : [exact, triad];
}

export function lookupGuitarVoicings(chord: string): GuitarVoicing[] {
  const parsed = parseChord(chord);
  if (!parsed) {
    return [];
  }

  const kind = voicingKind(parsed.quality);
  const pitch = rootPitchClass(parsed.root, parsed.rootAccidental);
  const byFrets = new Map<string, GuitarVoicing>();

  for (const name of openLookupNames(
    parsed.root,
    parsed.rootAccidental,
    parsed.quality,
    kind,
  )) {
    const open = OPEN_VOICINGS[name];
    if (open) {
      byFrets.set(fretsKey(open), open);
    }
  }

  for (const form of CAGED_FORMS) {
    const voicing = formVoicing(form, pitch, kind);
    if (!voicing) {
      continue;
    }
    const key = fretsKey(voicing);
    if (!byFrets.has(key)) {
      byFrets.set(key, voicing);
    }
  }

  return [...byFrets.values()].sort(
    (left, right) => neckPosition(left) - neckPosition(right),
  );
}

export function lookupGuitarVoicing(chord: string): GuitarVoicing | null {
  return lookupGuitarVoicings(chord)[0] ?? null;
}

export function collectUniqueChords(
  sections: Array<{ lines: string[] }>,
): string[] {
  const seen = new Set<string>();
  const chords: string[] = [];

  for (const section of sections) {
    for (const line of section.lines) {
      if (!isChordLine(line)) {
        continue;
      }
      for (const token of tokenizeLine(line)) {
        if (isSpecialChordToken(token.text) || !parseChord(token.text)) {
          continue;
        }
        if (seen.has(token.text)) {
          continue;
        }
        seen.add(token.text);
        chords.push(token.text);
      }
    }
  }

  return chords;
}
