import { chartHasReadableContent } from "@/lib/import/chart-text";
import { parseHtmlChart } from "@/lib/import/html";
import { parsePagesChart } from "@/lib/import/pages";
import { parsePdfChart } from "@/lib/import/pdf";
import {
  sourceLabelFromFilename,
  titleFromFilename,
} from "@/lib/import/source";
import type { ChartParseOptions, ChartParseResult } from "@/lib/import/types";

export const IMPORT_FILE_ACCEPT = {
  "application/pdf": [".pdf"],
  "text/html": [".html", ".htm"],
  "application/vnd.apple.pages": [".pages"],
  "application/x-iwork-pages-sffpages": [".pages"],
} as const;

function extensionOf(filename: string): string {
  const match = /\.([^.]+)$/.exec(filename.toLowerCase());
  return match?.[1] ?? "";
}

function looksLikePdf(data: Uint8Array): boolean {
  return (
    data.length >= 4 &&
    data[0] === 0x25 &&
    data[1] === 0x50 &&
    data[2] === 0x44 &&
    data[3] === 0x46
  );
}

function looksLikeZip(data: Uint8Array): boolean {
  return data.length >= 2 && data[0] === 0x50 && data[1] === 0x4b;
}

export async function parseChartFile(
  filename: string,
  data: Uint8Array,
  options: ChartParseOptions = {},
): Promise<ChartParseResult> {
  const extension = extensionOf(filename);
  const parseOptions: ChartParseOptions = {
    title: options.title,
    sourceLabel: options.sourceLabel ?? sourceLabelFromFilename(filename),
    sourceUrl: options.sourceUrl ?? "",
    artist: options.artist,
  };

  let result: ChartParseResult;
  if (extension === "pdf" || looksLikePdf(data)) {
    result = await parsePdfChart(data, parseOptions);
  } else if (
    extension === "pages" ||
    (looksLikeZip(data) && extension === "pages")
  ) {
    result = await parsePagesChart(data, parseOptions);
  } else if (extension === "html" || extension === "htm") {
    const html = new TextDecoder().decode(data);
    result = parseHtmlChart(html, parseOptions);
  } else if (looksLikeZip(data)) {
    result = await parsePagesChart(data, parseOptions);
  } else {
    throw new Error("Import a Pages file, PDF, or saved HTML page.");
  }

  if (!chartHasReadableContent(result)) {
    throw new Error("That file did not contain a readable chord chart.");
  }
  if (result.draft.title === "Untitled Song") {
    result.draft.title = titleFromFilename(filename);
  }
  return result;
}
