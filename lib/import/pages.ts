import { unzipSync } from "fflate";
import { parsePdfChart } from "@/lib/import/pdf";
import type { ChartParseOptions, ChartParseResult } from "@/lib/import/types";

export const PAGES_PREVIEW_MISSING =
  "This Pages file has no preview PDF. Export it as PDF and import that, or run pnpm song:import on this Mac.";

function previewPdf(files: Record<string, Uint8Array>): Uint8Array | null {
  const names = Object.keys(files);
  const preferred = [
    "preview.pdf",
    "Preview.pdf",
    "QuickLook/Preview.pdf",
    "quicklook/preview.pdf",
  ];
  for (const name of preferred) {
    const match = names.find(
      (item) => item === name || item.endsWith(`/${name}`),
    );
    if (match && files[match]) {
      return files[match];
    }
  }
  const anyPdf = names.find((name) => name.toLowerCase().endsWith(".pdf"));
  return anyPdf ? (files[anyPdf] ?? null) : null;
}

export function extractPagesPreviewPdf(data: Uint8Array): Uint8Array {
  const files = unzipSync(data, {
    filter(file) {
      return file.name.toLowerCase().endsWith(".pdf");
    },
  });
  const pdf = previewPdf(files);
  if (!pdf) {
    throw new Error(PAGES_PREVIEW_MISSING);
  }
  return pdf;
}

export async function parsePagesChart(
  data: Uint8Array,
  options: ChartParseOptions = {},
): Promise<ChartParseResult> {
  return parsePdfChart(extractPagesPreviewPdf(data), options);
}
