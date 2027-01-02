import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { BUNDLED_SONGS } from "@/content/songs";
import { PAGE_HEIGHT, PAGE_WIDTH } from "@/lib/chart/layout";
import { songFromCatalog } from "@/lib/editor/hydrate";
import { exportSongPdf } from "@/lib/pdf/export-chart";

async function loadFonts() {
  const fontsDir = path.join(process.cwd(), "public/fonts");
  const [interRegular, interSemiBold, paperMono] = await Promise.all([
    readFile(path.join(fontsDir, "Inter-Regular.ttf")),
    readFile(path.join(fontsDir, "Inter-SemiBold.ttf")),
    readFile(path.join(fontsDir, "PaperMono-Regular.ttf")),
  ]);
  return { interRegular, interSemiBold, paperMono };
}

describe("exportSongPdf", () => {
  it("writes a US Letter PDF with embedded fonts and a header URI link", async () => {
    const bundled = BUNDLED_SONGS.find((item) => item.id === "silent-night");
    expect(bundled).toBeDefined();
    if (!bundled) {
      return;
    }
    const song = songFromCatalog(bundled);

    const bytes = await exportSongPdf(song, await loadFonts());
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);

    const page = pdf.getPage(0);
    expect(page.getWidth()).toBe(PAGE_WIDTH);
    expect(page.getHeight()).toBe(PAGE_HEIGHT);

    const annots = page.node.Annots();
    expect(annots?.size()).toBe(1);
    const annot = pdf.context.lookup(annots!.get(0));
    expect(annot).toBeInstanceOf(PDFDict);
    const action = (annot as PDFDict).lookup(PDFName.of("A"));
    expect(action).toBeInstanceOf(PDFDict);
    const uri = (action as PDFDict).lookup(PDFName.of("URI"));
    expect(uri).toBeInstanceOf(PDFString);
    expect((uri as PDFString).decodeText()).toBe(
      "https://tabs.ultimate-guitar.com/tab/misc-christmas/silent-night-chords-1201071",
    );

    const fonts = page.node.Resources()?.lookup(PDFName.of("Font"));
    expect(fonts).toBeInstanceOf(PDFDict);
    const fontNames = [...(fonts as PDFDict).entries()].map(([, value]) => {
      const font = pdf.context.lookup(value);
      if (!(font instanceof PDFDict)) {
        return "";
      }
      return font.lookup(PDFName.of("BaseFont"))?.toString() ?? "";
    });
    expect(fontNames.some((name) => name.includes("Inter"))).toBe(true);
    expect(fontNames.some((name) => /PaperMono|Paper Mono/.test(name))).toBe(
      true,
    );
  });

  it("paginates a long chart onto letter pages", async () => {
    const bundled = BUNDLED_SONGS.find((item) => item.id === "nine-to-five");
    expect(bundled).toBeDefined();
    if (!bundled) {
      return;
    }
    const song = songFromCatalog(bundled);

    const bytes = await exportSongPdf(song, await loadFonts());
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });
});
