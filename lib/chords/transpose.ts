import {
  isChordLine,
  parseChord,
  tokenizeChordLine,
  type ParsedChord,
} from "@/lib/chords/parse";
import {
  formatKey,
  keyPitchClass,
  notePitchClass,
  parseKey,
} from "@/lib/chords/keys";

function spellNote(
  note: string,
  accidental: ParsedChord["rootAccidental"],
  semitones: number,
  spelling: "sharp" | "flat",
): string {
  return formatKey(
    notePitchClass(note, accidental) + semitones,
    false,
    spelling,
  );
}

export function transposeChordToken(
  token: string,
  semitones: number,
  spelling: "sharp" | "flat",
): string {
  const parsed = parseChord(token);
  if (!parsed) {
    return token;
  }

  const root = spellNote(
    parsed.root,
    parsed.rootAccidental,
    semitones,
    spelling,
  );
  const bass =
    parsed.bass === null
      ? ""
      : `/${spellNote(parsed.bass, parsed.bassAccidental, semitones, spelling)}`;

  return `${root}${parsed.quality}${bass}`;
}

export function transposeChordLine(
  line: string,
  semitones: number,
  spelling: "sharp" | "flat",
): string {
  if (!isChordLine(line)) {
    return line;
  }

  const tokens = tokenizeChordLine(line);
  if (tokens.length === 0) {
    return line;
  }

  let result = "";
  for (const token of tokens) {
    const transposed =
      token.prefix +
      transposeChordToken(token.chord, semitones, spelling) +
      token.suffix;
    if (result.length < token.start) {
      result += " ".repeat(token.start - result.length);
    } else if (
      result.length >= token.start &&
      result.length > 0 &&
      !result.endsWith(" ")
    ) {
      result += " ";
    }
    result += transposed;
  }

  return result;
}

export function transposeLines(
  lines: string[],
  semitones: number,
  spelling: "sharp" | "flat",
): string[] {
  return lines.map((line) =>
    isChordLine(line) ? transposeChordLine(line, semitones, spelling) : line,
  );
}

export function keySemitoneDelta(
  fromKey: string,
  toKey: string,
): number | null {
  const from = keyPitchClass(fromKey);
  const to = keyPitchClass(toKey);
  if (from === null || to === null || !parseKey(fromKey) || !parseKey(toKey)) {
    return null;
  }
  let delta = to - from;
  if (delta > 6) delta -= 12;
  if (delta < -6) delta += 12;
  return delta;
}
