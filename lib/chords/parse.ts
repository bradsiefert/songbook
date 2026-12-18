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

function lineWithoutAnnotations(line: string): string {
  return line.replace(/\([^)]*\)/g, " ");
}

export function isChordLine(line: string): boolean {
  const tokens = lineWithoutAnnotations(line)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) {
    return false;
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
