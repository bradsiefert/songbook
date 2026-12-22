export type AccidentalPreference = "auto" | "sharp" | "flat"

export type PitchSpelling = {
  name: string
  pitchClass: number
}

const SHARP_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const

const FLAT_NAMES = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const

const NOTE_TO_PC: Record<string, number> = {
  C: 0,
  "B#": 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11,
}

const SHARP_KEYS = new Set([
  "G",
  "D",
  "A",
  "E",
  "B",
  "F#",
  "C#",
  "G#",
  "D#",
  "A#",
  "E#",
  "B#",
  "Em",
  "Bm",
  "F#m",
  "C#m",
  "G#m",
  "D#m",
  "A#m",
])

const FLAT_KEYS = new Set([
  "F",
  "Bb",
  "Eb",
  "Ab",
  "Db",
  "Gb",
  "Cb",
  "Fb",
  "Dm",
  "Gm",
  "Cm",
  "Fm",
  "Bbm",
  "Ebm",
  "Abm",
  "Dbm",
  "Gbm",
])

export const KEY_OPTIONS = [
  "C",
  "C#",
  "Db",
  "D",
  "D#",
  "Eb",
  "E",
  "F",
  "F#",
  "Gb",
  "G",
  "G#",
  "Ab",
  "A",
  "A#",
  "Bb",
  "B",
] as const

export function normalizeKey(key: string): string {
  return key.trim().replace("♯", "#").replace("♭", "b")
}

const KEY_CHANGE_SPLIT = /\s*(?:→|->|=>)\s*/

export function startingKeyLabel(key: string): string {
  const trimmed = key.trim()
  const first = trimmed.split(KEY_CHANGE_SPLIT)[0]?.trim()
  return first || trimmed
}

export function parseKey(key: string): {
  tonic: string
  accidental: "" | "#" | "b"
  minor: boolean
} | null {
  const normalized = normalizeKey(key)
  const match = /^([A-G])([#b]?)(m|min|minor)?$/i.exec(normalized)
  if (!match) {
    return null
  }
  return {
    tonic: match[1].toUpperCase(),
    accidental: (match[2] as "" | "#" | "b") ?? "",
    minor: Boolean(match[3]),
  }
}

export function keyPitchClass(key: string): number | null {
  const parsed = parseKey(key)
  if (!parsed) {
    return null
  }
  return NOTE_TO_PC[`${parsed.tonic}${parsed.accidental}`] ?? null
}

export function notePitchClass(note: string, accidental: "" | "#" | "b"): number {
  return NOTE_TO_PC[`${note}${accidental}`] ?? 0
}

export function preferFlatsForKey(key: string): boolean {
  const normalized = normalizeKey(key)
  if (FLAT_KEYS.has(normalized)) {
    return true
  }
  if (SHARP_KEYS.has(normalized)) {
    return false
  }
  const parsed = parseKey(normalized)
  if (!parsed) {
    return false
  }
  return parsed.accidental === "b"
}

const AUTO_FLAT_PITCH_CLASSES = new Set([1, 3, 8, 10])

export function spellingForPreference(
  preference: AccidentalPreference,
  key: string,
): "sharp" | "flat" {
  switch (preference) {
    case "sharp":
      return "sharp"
    case "flat":
      return "flat"
    case "auto": {
      if (preferFlatsForKey(key)) {
        return "flat"
      }
      const pc = keyPitchClass(key)
      if (pc !== null && AUTO_FLAT_PITCH_CLASSES.has(pc) && !SHARP_KEYS.has(normalizeKey(key))) {
        return "flat"
      }
      return "sharp"
    }
    default: {
      const exhaustive: never = preference
      return exhaustive
    }
  }
}

export function spellPitchClass(
  pitchClass: number,
  spelling: "sharp" | "flat",
): string {
  const pc = ((pitchClass % 12) + 12) % 12
  return spelling === "flat" ? FLAT_NAMES[pc] : SHARP_NAMES[pc]
}

export function formatKey(
  pitchClass: number,
  minor: boolean,
  spelling: "sharp" | "flat",
): string {
  const tonic = spellPitchClass(pitchClass, spelling)
  return minor ? `${tonic}m` : tonic
}

export function transposeKeyName(
  key: string,
  semitones: number,
  preference: AccidentalPreference,
): string {
  const parsed = parseKey(key)
  const pc = keyPitchClass(key)
  if (!parsed || pc === null) {
    return key
  }
  const nextPc = pc + semitones
  if (preference === "sharp" || preference === "flat") {
    return formatKey(nextPc, parsed.minor, preference)
  }

  const sharpName = formatKey(nextPc, parsed.minor, "sharp")
  const flatName = formatKey(nextPc, parsed.minor, "flat")
  if (FLAT_KEYS.has(flatName)) {
    return flatName
  }
  if (SHARP_KEYS.has(sharpName)) {
    return sharpName
  }
  const pcNormalized = ((nextPc % 12) + 12) % 12
  return AUTO_FLAT_PITCH_CLASSES.has(pcNormalized) ? flatName : sharpName
}

export function semitonesBetween(fromKey: string, toKey: string): number | null {
  const from = keyPitchClass(fromKey)
  const to = keyPitchClass(toKey)
  if (from === null || to === null) {
    return null
  }
  return ((to - from) % 12 + 12) % 12
}

export function shortestSemitoneDelta(fromKey: string, toKey: string): number | null {
  const delta = semitonesBetween(fromKey, toKey)
  if (delta === null) {
    return null
  }
  return delta > 6 ? delta - 12 : delta
}
