import {
  getDocument,
  GlobalWorkerOptions,
  VerbosityLevel,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import { parseChartText } from "@/lib/import/chart-text";
import { pdfGlyphsToText, type PdfGlyph } from "@/lib/import/pdf-lines";
import type { ChartParseOptions, ChartParseResult } from "@/lib/import/types";

let workerConfigured = false;

function configureWorker(): void {
  if (workerConfigured) {
    return;
  }
  if (typeof window !== "undefined") {
    GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
  }
  workerConfigured = true;
}

function isTextItem(
  item: unknown,
): item is { str: string; transform: number[]; width: number; height: number } {
  return Boolean(
    item &&
    typeof item === "object" &&
    "str" in item &&
    "transform" in item &&
    typeof (item as { str: unknown }).str === "string",
  );
}

export async function extractPdfText(data: Uint8Array): Promise<string> {
  configureWorker();
  const loadingTask = getDocument({
    data,
    verbosity: VerbosityLevel.ERRORS,
    useSystemFonts: true,
    useWorkerFetch: false,
  });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const glyphs: PdfGlyph[] = [];
      for (const item of content.items) {
        if (!isTextItem(item) || item.str === "") {
          continue;
        }
        glyphs.push({
          str: item.str,
          x: item.transform[4] ?? 0,
          y: item.transform[5] ?? 0,
          width: item.width,
          height: item.height || Math.abs(item.transform[3] ?? 0) || 10,
        });
      }
      pages.push(pdfGlyphsToText(glyphs));
    }
  } finally {
    await loadingTask.destroy();
  }

  return pages.join("\n\n");
}

export async function parsePdfChart(
  data: Uint8Array,
  options: ChartParseOptions = {},
): Promise<ChartParseResult> {
  return parseChartText(await extractPdfText(data), options);
}
