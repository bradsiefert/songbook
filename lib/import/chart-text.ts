import { isChordLine, isChordToken } from "@/lib/chords/parse";
import type {
  ChartDraftSection,
  ChartParseOptions,
  ChartParseResult,
} from "@/lib/import/types";

const KEY_LINE =
  /^(?:key|original key|played in)\s*[:\-]?\s*([A-G](?:#|b|♯|♭)?(?:\s*(?:major|minor|maj|min|m))?)\s*$/i;
const KEY_INLINE = /\bkey\s*[:\-]\s*([A-G](?:#|b|♯|♭)?m?)\b/i;
const TIME_LINE =
  /^(?:time(?:\s*signature)?|meter)\s*[:\-]?\s*(\d+\s*\/\s*\d+)\s*$/i;
const TIME_INLINE =
  /\b(?:time(?:\s*signature)?|meter)\s*[:\-]\s*(\d+\s*\/\s*\d+)\b/i;
const BPM_LINE = /^(?:tempo|bpm)\s*[:\-]?\s*(\d{2,3})\s*(?:bpm)?\s*$/i;
const BPM_INLINE =
  /\b(?:tempo|bpm)\s*[:\-]?\s*(\d{2,3})\b|\b(\d{2,3})\s*bpm\b/i;
const ARTIST_LINE = /^(?:artist|songwriter|by)\s*[:\-]\s*(.+)$/i;
const TITLE_LINE = /^(?:title|song)\s*[:\-]\s*(.+)$/i;
const SECTION_HEADING =
  /^\s*(?:\[([^\]]+)\]|\(([^)]+)\)|((?:intro|verse|chorus|pre[- ]?chorus|bridge|outro|instrumental|interlude|solo|hook|refrain|ending|coda|tag|breakdown)(?:\s*\d+)?))\s*:?\s*$/i;
const INLINE_CHORD = /\[([^[\]]+)\]/g;

function normalizeNewlines(text: string): string {
  return text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ");
}

function trimBlankEdges(lines: string[]): string[] {
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start]?.trim() === "") {
    start += 1;
  }
  while (end > start && lines[end - 1]?.trim() === "") {
    end -= 1;
  }
  return lines.slice(start, end);
}

function collapseBlankLines(lines: string[]): string[] {
  const next: string[] = [];
  for (const line of lines) {
    if (line.trim() === "" && next[next.length - 1]?.trim() === "") {
      continue;
    }
    next.push(line.replace(/\s+$/g, ""));
  }
  return trimBlankEdges(next);
}

function sectionLabel(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed;
  }
  return `[${trimmed.replace(/^\[|\]$/g, "")}]`;
}

function headingLabel(line: string): string | null {
  const match = SECTION_HEADING.exec(line.trim());
  if (!match) {
    return null;
  }
  const label = match[1] ?? match[2] ?? match[3];
  if (!label) {
    return null;
  }
  return sectionLabel(label);
}

function normalizeKey(value: string): string {
  const compact = value.replace(/♯/g, "#").replace(/♭/g, "b").trim();
  const match = /^([A-G])([#b]?)(m|min|minor)?$/i.exec(
    compact.replace(/\s+/g, ""),
  );
  if (!match) {
    return compact;
  }
  const root = `${match[1]?.toUpperCase() ?? ""}${match[2] ?? ""}`;
  return match[3] ? `${root}m` : root;
}

function bracketContentsAreChords(line: string): boolean {
  const matches = [...line.matchAll(INLINE_CHORD)];
  return (
    matches.length > 0 &&
    matches.every((match) => isChordToken(match[1]?.trim() ?? ""))
  );
}

export function expandInlineChords(line: string): string[] {
  if (!bracketContentsAreChords(line)) {
    return [line];
  }

  let lyric = "";
  let chordLine = "";
  let cursor = 0;
  const pattern = /\[([^[\]]+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    lyric += line.slice(cursor, match.index);
    const chord = match[1]?.trim() ?? "";
    if (chordLine.length > 0 && chordLine.length >= lyric.length) {
      chordLine += " ";
    }
    if (chordLine.length < lyric.length) {
      chordLine += " ".repeat(lyric.length - chordLine.length);
    }
    chordLine += chord;
    cursor = match.index + match[0].length;
  }
  lyric += line.slice(cursor);

  if (lyric.trim() === "") {
    return [chordLine.trimEnd()];
  }
  return [chordLine.trimEnd(), lyric.replace(/\s+$/g, "")];
}

function isMetaLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    KEY_LINE.test(trimmed) ||
    TIME_LINE.test(trimmed) ||
    BPM_LINE.test(trimmed) ||
    ARTIST_LINE.test(trimmed) ||
    TITLE_LINE.test(trimmed)
  );
}

function looksLikeTitle(line: string): boolean {
  const trimmed = line.trim();
  if (
    !trimmed ||
    headingLabel(trimmed) ||
    isChordLine(trimmed) ||
    isMetaLine(trimmed)
  ) {
    return false;
  }
  if (trimmed.length > 80) {
    return false;
  }
  return !/https?:\/\//i.test(trimmed);
}

function defaultSection(): ChartDraftSection {
  return { label: "[Verse]", lines: [] };
}

export function parseChartText(
  text: string,
  options: ChartParseOptions = {},
): ChartParseResult {
  const rawLines = collapseBlankLines(
    normalizeNewlines(text)
      .split("\n")
      .flatMap((line) => expandInlineChords(line)),
  );

  let title = options.title?.trim() ?? "";
  let artist = options.artist?.trim() ?? "";
  let key = "";
  let timeSignature = "";
  let bpm = "";
  const body: string[] = [];
  let sawContent = false;

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!sawContent && trimmed === "") {
      continue;
    }

    const titleMatch = TITLE_LINE.exec(trimmed);
    if (titleMatch?.[1] && !title) {
      title = titleMatch[1].trim();
      continue;
    }

    const artistMatch = ARTIST_LINE.exec(trimmed);
    if (artistMatch?.[1] && !artist) {
      artist = artistMatch[1].trim();
      continue;
    }

    const keyMatch = KEY_LINE.exec(trimmed) ?? KEY_INLINE.exec(trimmed);
    if (
      keyMatch?.[1] &&
      !key &&
      (KEY_LINE.test(trimmed) || trimmed.length < 40)
    ) {
      key = normalizeKey(keyMatch[1]);
      if (KEY_LINE.test(trimmed)) {
        continue;
      }
    }

    const timeMatch = TIME_LINE.exec(trimmed) ?? TIME_INLINE.exec(trimmed);
    if (
      timeMatch?.[1] &&
      !timeSignature &&
      (TIME_LINE.test(trimmed) || trimmed.length < 40)
    ) {
      timeSignature = timeMatch[1].replace(/\s+/g, "");
      if (TIME_LINE.test(trimmed)) {
        continue;
      }
    }

    const bpmMatch = BPM_LINE.exec(trimmed) ?? BPM_INLINE.exec(trimmed);
    const bpmValue = bpmMatch?.[1] ?? bpmMatch?.[2];
    if (bpmValue && !bpm && (BPM_LINE.test(trimmed) || trimmed.length < 40)) {
      bpm = bpmValue;
      if (BPM_LINE.test(trimmed)) {
        continue;
      }
    }

    if (!title && !sawContent && looksLikeTitle(line)) {
      title = trimmed;
      continue;
    }

    sawContent = true;
    body.push(line);
  }

  const sections: ChartDraftSection[] = [];
  let current = defaultSection();
  let started = false;

  for (const line of body) {
    const heading = headingLabel(line);
    if (heading) {
      if (started || current.lines.length > 0) {
        sections.push({
          ...current,
          lines: trimBlankEdges(current.lines),
        });
      }
      current = { label: heading, lines: [] };
      started = true;
      continue;
    }
    current.lines.push(line);
  }

  if (started || current.lines.some((line) => line.trim() !== "")) {
    sections.push({
      ...current,
      lines: trimBlankEdges(current.lines),
    });
  }

  const usable = sections.filter(
    (section) =>
      section.lines.some((line) => line.trim() !== "") || sections.length === 1,
  );
  const finalSections =
    usable.length > 0
      ? usable.map((section) => ({
          label: section.label,
          lines: section.lines.length > 0 ? section.lines : [""],
        }))
      : [{ label: "[Verse]", lines: [""] }];

  const warnings: string[] = [];
  const contentLines = finalSections.flatMap((section) =>
    section.lines.filter((line) => line.trim() !== ""),
  );
  const chordLines = contentLines.filter((line) => isChordLine(line));
  if (!key) {
    warnings.push("No key found. Using C.");
    key = "C";
  }
  if (
    chordLines.length === 0 ||
    chordLines.length / Math.max(contentLines.length, 1) < 0.08
  ) {
    warnings.push(
      "Almost no chord lines were found. Check the alignment before adding this chart.",
    );
  }
  if (!title) {
    title = "Untitled Song";
    warnings.push("No title found.");
  }
  if (!artist) {
    artist = "Songwriter and/or Artist";
  }

  return {
    draft: {
      title,
      artist,
      key,
      timeSignature: timeSignature || "4/4",
      bpm,
      sourceLabel: options.sourceLabel ?? "",
      sourceUrl: options.sourceUrl ?? "",
      sections: finalSections,
    },
    warnings,
  };
}

export function chartHasReadableContent(result: ChartParseResult): boolean {
  return result.draft.sections.some((section) =>
    section.lines.some((line) => line.trim() !== ""),
  );
}
