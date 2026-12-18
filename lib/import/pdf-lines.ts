export type PdfGlyph = {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

function median(values: number[]): number {
  if (values.length === 0) {
    return 6;
  }
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 6;
}

export function pdfGlyphsToText(glyphs: PdfGlyph[]): string {
  const usable = glyphs.filter((glyph) => glyph.str.length > 0);
  if (usable.length === 0) {
    return "";
  }

  const lines: PdfGlyph[][] = [];
  const ordered = [...usable].sort((a, b) => b.y - a.y || a.x - b.x);
  for (const glyph of ordered) {
    const line = lines[lines.length - 1];
    const tolerance = Math.max(2, glyph.height * 0.45);
    if (!line || Math.abs((line[0]?.y ?? glyph.y) - glyph.y) > tolerance) {
      lines.push([glyph]);
      continue;
    }
    line.push(glyph);
  }

  const charWidths = usable
    .filter((glyph) => glyph.str.trim() !== "" && glyph.width > 0)
    .map((glyph) => glyph.width / Math.max(glyph.str.length, 1));
  const charWidth = Math.max(median(charWidths), 1);

  return lines
    .map((line) => {
      const sorted = [...line].sort((a, b) => a.x - b.x);
      let text = "";
      let cursor: number | null = null;
      for (const glyph of sorted) {
        if (cursor !== null) {
          const gap = glyph.x - cursor;
          if (gap > charWidth * 0.35) {
            const spaces = Math.max(1, Math.round(gap / charWidth));
            text += " ".repeat(spaces);
          }
        }
        text += glyph.str;
        cursor =
          glyph.x + Math.max(glyph.width, glyph.str.length * charWidth * 0.5);
      }
      return text.replace(/\s+$/g, "");
    })
    .join("\n");
}
