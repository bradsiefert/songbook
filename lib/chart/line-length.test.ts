import { describe, expect, it } from "vitest";
import {
  MAX_CHART_LINE_LENGTH,
  chartLineLength,
  findOverlongChartLines,
} from "@/lib/chart/line-length";

describe("MAX_CHART_LINE_LENGTH", () => {
  it("is the 80 characters that fit the PDF lyric column", () => {
    expect(MAX_CHART_LINE_LENGTH).toBe(80);
  });
});

describe("findOverlongChartLines", () => {
  it("reports lyric and chord lines past the limit", () => {
    const overlong = findOverlongChartLines([
      { label: "[Verse]", lines: ["C" + " ".repeat(88) + "G", "short"] },
      { label: "[Bridge]", lines: ["x".repeat(81)] },
    ]);

    expect(overlong).toEqual([
      {
        sectionLabel: "[Verse]",
        sectionIndex: 0,
        lineIndex: 0,
        length: 90,
        overflowBy: 10,
        preview: "C" + " ".repeat(47),
      },
      {
        sectionLabel: "[Bridge]",
        sectionIndex: 1,
        lineIndex: 0,
        length: 81,
        overflowBy: 1,
        preview: "x".repeat(48),
      },
    ]);
  });

  it("allows a line of exactly the limit and ignores trailing spaces", () => {
    expect(
      findOverlongChartLines([
        { label: "[Verse]", lines: ["a".repeat(80), "b".repeat(80) + "    "] },
      ]),
    ).toEqual([]);
    expect(chartLineLength("abc   ")).toBe(3);
  });
});
