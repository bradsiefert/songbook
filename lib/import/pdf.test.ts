import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { parsePdfChart } from "@/lib/import/pdf";

async function chartPdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const font = await pdf.embedFont(StandardFonts.Courier);
  page.drawText("Country Roads", { x: 72, y: 720, size: 14, font });
  page.drawText("Key: G", { x: 72, y: 700, size: 12, font });
  page.drawText("[Verse]", { x: 72, y: 670, size: 12, font });
  page.drawText("G", { x: 72, y: 650, size: 12, font });
  page.drawText("D", { x: 144, y: 650, size: 12, font });
  page.drawText("Almost heaven", { x: 72, y: 634, size: 12, font });
  return pdf.save();
}

describe("parsePdfChart", () => {
  it("rebuilds a chord line from positioned glyphs", async () => {
    const result = await parsePdfChart(await chartPdf());
    expect(result.draft.title).toBe("Country Roads");
    expect(result.draft.key).toBe("G");
    const lines = result.draft.sections[0]?.lines ?? [];
    const chordLine = lines.find(
      (line) => line.includes("G") && line.includes("D"),
    );
    expect(chordLine).toBeDefined();
    expect(chordLine?.indexOf("D")).toBeGreaterThan(
      chordLine?.indexOf("G") ?? 0,
    );
    expect(lines.some((line) => line.includes("Almost heaven"))).toBe(true);
  });
});
