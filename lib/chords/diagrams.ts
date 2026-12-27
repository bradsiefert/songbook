import { notePitchClass } from "@/lib/chords/keys";
import {
  isChordLine,
  isMajorMarkedQuality,
  isMinorQuality,
  isSpecialChordToken,
  parseChord,
  tokenizeChordLine,
} from "@/lib/chords/parse";

export type CagedForm = "C" | "A" | "G" | "E" | "D";

export type GuitarVoicing = {
  frets: [number, number, number, number, number, number];
  barre?: { fret: number; from: number; to: number };
  form?: CagedForm;
};

type VoicingKind =
  | "major"
  | "minor"
  | "dom7"
  | "sus2"
  | "sus4"
  | "dim"
  | "aug";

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
  if (/sus2/i.test(quality)) {
    return "sus2";
  }
  if (/sus/i.test(quality)) {
    return "sus4";
  }
  if (/dim|°|ø/i.test(quality)) {
    return "dim";
  }
  if (isMinorQuality(quality)) {
    return /[b♭]5/.test(quality) ? "dim" : "minor";
  }
  if (/aug|\+|[#♯]5/i.test(quality)) {
    return "aug";
  }
  if (!isMajorMarkedQuality(quality) && /(?:^|[^0-9])7/.test(quality)) {
    return "dom7";
  }
  return "major";
}

type StringSpec = number | "mute";

type Shape = [
  StringSpec,
  StringSpec,
  StringSpec,
  StringSpec,
  StringSpec,
  StringSpec,
];

type FormSpec = {
  /** Open pitch class of the string that carries the root. */
  rootString: number;
  barre: boolean;
  /** Fret offsets from the root fret, low E to high E. */
  shapes: Partial<Record<VoicingKind, Shape>>;
};

const X = "mute";

const FORM_SPECS: Record<CagedForm, FormSpec> = {
  C: {
    rootString: 9,
    barre: false,
    shapes: {
      major: [X, 0, -1, -3, -2, -3],
      minor: [X, 0, -2, -3, -2, X],
      dom7: [X, 0, -1, 0, -2, -3],
      aug: [X, 0, -1, -2, -2, X],
    },
  },
  A: {
    rootString: 9,
    barre: true,
    shapes: {
      major: [X, 0, 2, 2, 2, 0],
      minor: [X, 0, 2, 2, 1, 0],
      dom7: [X, 0, 2, 0, 2, 0],
      sus2: [X, 0, 2, 2, 0, 0],
      sus4: [X, 0, 2, 2, 3, 0],
      dim: [X, 0, 1, 2, 1, X],
      aug: [X, 0, 3, 2, 2, X],
    },
  },
  G: {
    rootString: 4,
    barre: false,
    shapes: {
      major: [0, -1, -3, -3, -3, 0],
      dom7: [0, -1, -3, -3, -3, -2],
    },
  },
  E: {
    rootString: 4,
    barre: true,
    shapes: {
      major: [0, 2, 2, 1, 0, 0],
      minor: [0, 2, 2, 0, 0, 0],
      dom7: [0, 2, 0, 1, 0, 0],
      sus4: [0, 2, 2, 2, 0, 0],
      dim: [0, 1, 2, 0, X, X],
      aug: [0, X, 2, 1, 1, X],
    },
  },
  D: {
    rootString: 2,
    barre: false,
    shapes: {
      major: [X, X, 0, 2, 3, 2],
      minor: [X, X, 0, 2, 3, 1],
      dom7: [X, X, 0, 2, 1, 2],
      sus2: [X, X, 0, 2, 3, 0],
      sus4: [X, X, 0, 2, 3, 3],
      dim: [X, X, 0, 1, 3, 1],
      aug: [X, X, 0, 3, 3, 2],
    },
  },
};

function fretsFromRoot(
  root: number,
  shape: Shape,
): GuitarVoicing["frets"] | null {
  const frets: number[] = [];
  for (const spec of shape) {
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
  return frets as GuitarVoicing["frets"];
}

function barreAt(root: number, shape: Shape): GuitarVoicing["barre"] {
  const from = shape.indexOf(0);
  const to = shape.lastIndexOf(0);
  if (root === 0 || from === to) {
    return undefined;
  }
  return { fret: root, from, to };
}

function formVoicing(
  form: CagedForm,
  pitchClass: number,
  kind: VoicingKind,
): GuitarVoicing | null {
  const spec = FORM_SPECS[form];
  const shape = spec.shapes[kind];
  if (!shape) {
    return null;
  }
  const root = (pitchClass - spec.rootString + 12) % 12;
  const frets = fretsFromRoot(root, shape);
  if (!frets) {
    return null;
  }
  return {
    frets,
    barre: spec.barre ? barreAt(root, shape) : undefined,
    form,
  };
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

/** Suffix of the plain open chord that can stand in, or null when none can. */
function openFallbackSuffix(kind: VoicingKind): string | null {
  switch (kind) {
    case "major":
      return "";
    case "minor":
      return "m";
    case "dom7":
      return "7";
    case "sus2":
    case "sus4":
    case "dim":
    case "aug":
      return null;
    default: {
      const unhandled: never = kind;
      return unhandled;
    }
  }
}

function openLookupNames(
  root: string,
  accidental: "" | "#" | "b",
  quality: string,
  kind: VoicingKind,
): string[] {
  const exact = chordName(root, accidental, quality);
  const suffix = openFallbackSuffix(kind);
  if (suffix === null) {
    return [exact];
  }
  const fallback = chordName(root, accidental, suffix);
  return exact === fallback ? [exact] : [exact, fallback];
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
      for (const token of tokenizeChordLine(line)) {
        if (isSpecialChordToken(token.chord) || !parseChord(token.chord)) {
          continue;
        }
        if (seen.has(token.chord)) {
          continue;
        }
        seen.add(token.chord);
        chords.push(token.chord);
      }
    }
  }

  return chords;
}
