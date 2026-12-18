import { zipSync } from "fflate";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { PAGES_PREVIEW_MISSING, parsePagesChart } from "@/lib/import/pages";

async function previewPdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const font = await pdf.embedFont(StandardFonts.Courier);
  page.drawText("Biscuits", { x: 72, y: 720, size: 14, font });
  page.drawText("Key: C", { x: 72, y: 700, size: 12, font });
  page.drawText("[Chorus]", { x: 72, y: 670, size: 12, font });
  page.drawText("C", { x: 72, y: 650, size: 12, font });
  page.drawText("G", { x: 120, y: 650, size: 12, font });
  page.drawText("Warm little kitchen", { x: 72, y: 634, size: 12, font });
  return pdf.save();
}

describe("parsePagesChart", () => {
  it("reads the preview PDF inside a Pages zip", async () => {
    const archive = zipSync({
      "preview.pdf": await previewPdf(),
      "Index/Document.iwa": new Uint8Array([1, 2, 3]),
    });
    const result = await parsePagesChart(archive);
    expect(result.draft.title).toBe("Biscuits");
    expect(result.draft.key).toBe("C");
    expect(result.draft.sections[0]?.label).toBe("[Chorus]");
  });

  it("stops when the Pages file has no preview PDF", async () => {
    const archive = zipSync({
      "Index/Document.iwa": new Uint8Array([1, 2, 3]),
    });
    await expect(parsePagesChart(archive)).rejects.toThrow(
      PAGES_PREVIEW_MISSING,
    );
  });
});
