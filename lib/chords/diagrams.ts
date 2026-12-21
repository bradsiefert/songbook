import { notePitchClass } from "@/lib/chords/keys"
import {
  isChordLine,
  isSpecialChordToken,
  parseChord,
  tokenizeLine,
} from "@/lib/chords/parse"

export type GuitarVoicing = {
  frets: [number, number, number, number, number, number]
  barre?: { fret: number; from: number; to: number }
}

const OPEN_VOICINGS: Record<string, GuitarVoicing> = {
  C: { frets: [-1, 3, 2, 0, 1, 0] },
  C7: { frets: [-1, 3, 2, 3, 1, 0] },
  D: { frets: [-1, -1, 0, 2, 3, 2] },
  D7: { frets: [-1, -1, 0, 2, 1, 2] },
  Dm: { frets: [-1, -1, 0, 2, 3, 1] },
  Dm7: { frets: [-1, -1, 0, 2, 1, 1] },
  E: { frets: [0, 2, 2, 1, 0, 0] },
  E7: { frets: [0, 2, 0, 1, 0, 0] },
  Em: { frets: [0, 2, 2, 0, 0, 0] },
  Em7: { frets: [0, 2, 0, 0, 0, 0] },
  F: { frets: [1, 3, 3, 2, 1, 1], barre: { fret: 1, from: 0, to: 5 } },
  G: { frets: [3, 2, 0, 0, 0, 3] },
  G7: { frets: [3, 2, 0, 0, 0, 1] },
  A: { frets: [-1, 0, 2, 2, 2, 0] },
  A7: { frets: [-1, 0, 2, 0, 2, 0] },
  Am: { frets: [-1, 0, 2, 2, 1, 0] },
  Am7: { frets: [-1, 0, 2, 0, 1, 0] },
  B7: { frets: [-1, 2, 1, 2, 0, 2] },
  Bm: { frets: [-1, 2, 4, 4, 3, 2], barre: { fret: 2, from: 1, to: 5 } },
}

function chordName(
  root: string,
  accidental: "" | "#" | "b",
  quality: string,
): string {
  return `${root}${accidental}${quality}`
}

function rootPitchClass(root: string, accidental: "" | "#" | "b"): number {
  return notePitchClass(root, accidental)
}

function movableVoicing(
  pitchClass: number,
  kind: "major" | "minor" | "dom7",
): GuitarVoicing {
  const eFret = (pitchClass - 4 + 12) % 12
  const aFret = (pitchClass - 9 + 12) % 12
  const useE = eFret === 0 || (aFret !== 0 && eFret <= aFret)
  const fret = useE ? eFret : aFret

  if (useE) {
    if (kind === "minor") {
      return {
        frets: [fret, fret + 2, fret + 2, fret, fret, fret],
        barre: fret > 0 ? { fret, from: 0, to: 5 } : undefined,
      }
    }
    if (kind === "dom7") {
      return {
        frets: [fret, fret + 2, fret, fret + 1, fret, fret],
        barre: fret > 0 ? { fret, from: 0, to: 5 } : undefined,
      }
    }
    return {
      frets: [fret, fret + 2, fret + 2, fret + 1, fret, fret],
      barre: fret > 0 ? { fret, from: 0, to: 5 } : undefined,
    }
  }

  if (kind === "minor") {
    return {
      frets: [-1, fret, fret + 2, fret + 2, fret + 1, fret],
      barre: fret > 0 ? { fret, from: 1, to: 5 } : undefined,
    }
  }
  if (kind === "dom7") {
    return {
      frets: [-1, fret, fret + 2, fret, fret + 2, fret],
      barre: fret > 0 ? { fret, from: 1, to: 5 } : undefined,
    }
  }
  return {
    frets: [-1, fret, fret + 2, fret + 2, fret + 2, fret],
    barre: fret > 0 ? { fret, from: 1, to: 5 } : undefined,
  }
}

function voicingKind(quality: string): "major" | "minor" | "dom7" {
  if (/^(?:m(?!aj)|min|mi|-)/i.test(quality) && !/^maj/i.test(quality)) {
    return "minor"
  }
  if (
    !/^maj/i.test(quality) &&
    ((/(?:^|[^0-9])7/.test(quality) || quality === "7" || /^7/.test(quality)))
  ) {
    return "dom7"
  }
  return "major"
}

export function lookupGuitarVoicing(chord: string): GuitarVoicing | null {
  const parsed = parseChord(chord)
  if (!parsed) {
    return null
  }

  const exact = chordName(parsed.root, parsed.rootAccidental, parsed.quality)
  if (OPEN_VOICINGS[exact]) {
    return OPEN_VOICINGS[exact]
  }

  const withoutBass = exact
  if (parsed.bass && OPEN_VOICINGS[withoutBass]) {
    return OPEN_VOICINGS[withoutBass]
  }

  const triad = chordName(
    parsed.root,
    parsed.rootAccidental,
    voicingKind(parsed.quality) === "minor"
      ? "m"
      : voicingKind(parsed.quality) === "dom7"
        ? "7"
        : "",
  )
  if (OPEN_VOICINGS[triad]) {
    return OPEN_VOICINGS[triad]
  }

  return movableVoicing(
    rootPitchClass(parsed.root, parsed.rootAccidental),
    voicingKind(parsed.quality),
  )
}

export function collectUniqueChords(
  sections: Array<{ lines: string[] }>,
): string[] {
  const seen = new Set<string>()
  const chords: string[] = []

  for (const section of sections) {
    for (const line of section.lines) {
      if (!isChordLine(line)) {
        continue
      }
      for (const token of tokenizeLine(line)) {
        if (isSpecialChordToken(token.text) || !parseChord(token.text)) {
          continue
        }
        if (seen.has(token.text)) {
          continue
        }
        seen.add(token.text)
        chords.push(token.text)
      }
    }
  }

  return chords
}
