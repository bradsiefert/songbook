export type Accidental = "" | "#" | "b";

export type ParsedChord = {
  raw: string;
  root: string;
  rootAccidental: Accidental;
  quality: string;
  bass: string | null;
  bassAccidental: Accidental;
};

const ROOT_RE = /^([A-G])([#b♯♭]?)/;
const BASS_RE = /\/([A-G])([#b♯♭]?)$/;
const QUALITY_RE =
  /^(?:(?:maj|min|dim|aug|sus|add|alt|no|omit|ma|mi)|[mM+\-°øΔ])?(?:[0-9]+(?:\/[0-9]+)?)?(?:(?:(?:maj|min|dim|aug|sus|add|alt|no|omit)|[#b♯♭])[0-9]*|[0-9]+|\([^)]+\))*$/i;

const SPECIAL_TOKENS = new Set([
  "N.C.",
  "N.C",
  "NC",
  "n.c.",
  "%",
  "/",
  "//",
  "|",
  "||",
  "|:",
  ":|",
  ":|:",
  ".",
  "-",
  "x",
  "X",
]);

function normalizeAccidental(value: string): Accidental {
  if (value === "#" || value === "♯") return "#";
  if (value === "b" || value === "♭") return "b";
  return "";
}

export function isSpecialChordToken(token: string): boolean {
  return SPECIAL_TOKENS.has(token);
}

export function parseChord(token: string): ParsedChord | null {
  const trimmed = token.trim();
  if (!trimmed || isSpecialChordToken(trimmed)) {
    return null;
  }

  const rootMatch = ROOT_RE.exec(trimmed);
  if (!rootMatch) {
    return null;
  }

  const root = rootMatch[1];
  const rootAccidental = normalizeAccidental(rootMatch[2] ?? "");
  let rest = trimmed.slice(rootMatch[0].length);

  let bass: string | null = null;
  let bassAccidental: Accidental = "";
  const bassMatch = BASS_RE.exec(rest);
  if (bassMatch && bassMatch.index !== undefined) {
    bass = bassMatch[1];
    bassAccidental = normalizeAccidental(bassMatch[2] ?? "");
    rest = rest.slice(0, bassMatch.index);
  }

  if (rest.length > 0 && !QUALITY_RE.test(rest)) {
    return null;
  }

  return {
    raw: trimmed,
    root,
    rootAccidental,
    quality: rest,
    bass,
    bassAccidental,
  };
}

export function isChordToken(token: string): boolean {
  return isSpecialChordToken(token) || parseChord(token) !== null;
}

/** True for qualities written as major: "maj7", "ma7", "M7", "Δ7". */
export function isMajorMarkedQuality(quality: string): boolean {
  if (/^mi/i.test(quality)) {
    return false;
  }
  return (
    /^ma/i.test(quality) || quality.startsWith("M") || quality.startsWith("Δ")
  );
}

export function isMinorQuality(quality: string): boolean {
  if (isMajorMarkedQuality(quality)) {
    return false;
  }
  return /^(?:m|-)/i.test(quality);
}

function lineWithoutAnnotations(line: string): string {
  return line.replace(/\([^)]*\)/g, " ");
}

function chordAsideSpans(line: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  for (const match of line.matchAll(/\(([^()]*)\)/g)) {
    const inner = match[1].trim().split(/\s+/).filter(Boolean);
    if (
      inner.length > 0 &&
      inner.every((token) => isChordToken(token)) &&
      inner.some((token) => parseChord(token) !== null)
    ) {
      spans.push([match.index, match.index + match[0].length]);
    }
  }
  return spans;
}

export function isChordLine(line: string): boolean {
  const tokens = lineWithoutAnnotations(line)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) {
    return chordAsideSpans(line).length > 0;
  }
  return tokens.every((token) => isChordToken(token));
}

export type LineToken = {
  text: string;
  start: number;
  end: number;
};

export function tokenizeLine(line: string): LineToken[] {
  const tokens: LineToken[] = [];
  const re = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line)) !== null) {
    tokens.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return tokens;
}

export type ChordLineToken = LineToken & {
  prefix: string;
  chord: string;
  suffix: string;
};

/**
 * Tokens of a chord line. A parenthesized aside that holds only chords, like
 * "(Fm7 Ebm7)", yields its chords in `chord` with the parentheses split off
 * into `prefix` and `suffix`. Other asides, like "(x2)", stay whole.
 */
export function tokenizeChordLine(line: string): ChordLineToken[] {
  const spans = chordAsideSpans(line);
  return tokenizeLine(line).map((token) => {
    const inAside = spans.some(
      ([start, end]) => token.start >= start && token.end <= end,
    );
    if (!inAside) {
      return { ...token, prefix: "", chord: token.text, suffix: "" };
    }
    const prefix = token.text.startsWith("(") ? "(" : "";
    const suffix = token.text.endsWith(")") ? ")" : "";
    return {
      ...token,
      prefix,
      chord: token.text.slice(prefix.length, token.text.length - suffix.length),
      suffix,
    };
  });
}
