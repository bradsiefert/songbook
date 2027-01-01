import { BODY_SIZE, CONTENT_RIGHT, MARGIN_LEFT } from "@/lib/chart/layout";

/**
 * Paper Mono advance width, in em. Every glyph used in chart lines,
 * including spaces, is 606 units on a 1000-unit em.
 */
export const PAPER_MONO_ADVANCE_EM = 0.606;

/** Width of the lyric column on the 612pt chart page: 486pt. */
export const CHART_LINE_WIDTH = CONTENT_RIGHT - MARGIN_LEFT;

/**
 * Longest chart line that stays inside the lyric column.
 * PDF export draws Paper Mono at 10pt, so 80 characters end at 574.8pt,
 * just inside the 576pt right edge of the column. The screen draws the
 * same font slightly smaller, so 80 is safe there too.
 */
export const MAX_CHART_LINE_LENGTH = Math.floor(
  CHART_LINE_WIDTH / (BODY_SIZE * PAPER_MONO_ADVANCE_EM),
);

export type ChartLineSection = {
  label: string;
  lines: readonly string[];
};

export type OverlongChartLine = {
  sectionLabel: string;
  sectionIndex: number;
  lineIndex: number;
  length: number;
  overflowBy: number;
  preview: string;
};

/** Trailing spaces take up room but draw nothing, so they do not count. */
export function chartLineLength(line: string): number {
  return line.trimEnd().length;
}

export function findOverlongChartLines(
  sections: readonly ChartLineSection[],
  maxLength = MAX_CHART_LINE_LENGTH,
): OverlongChartLine[] {
  const overlong: OverlongChartLine[] = [];

  sections.forEach((section, sectionIndex) => {
    section.lines.forEach((line, lineIndex) => {
      const length = chartLineLength(line);
      if (length <= maxLength) {
        return;
      }
      overlong.push({
        sectionLabel: section.label,
        sectionIndex,
        lineIndex,
        length,
        overflowBy: length - maxLength,
        preview: line.trimEnd().slice(0, 48),
      });
    });
  });

  return overlong;
}
