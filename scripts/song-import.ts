import { execFile } from "node:child_process";
import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import {
  chartHasReadableContent,
  parseChartText,
} from "../lib/import/chart-text";
import { fetchImportPage, URL_IMPORT_FAILED } from "../lib/import/fetch-page";
import { parseChartFile } from "../lib/import/file";
import { parseHtmlChart } from "../lib/import/html";
import { PAGES_PREVIEW_MISSING } from "../lib/import/pages";
import { sourceLabelFromUrl } from "../lib/import/source";
import { slugifySongTitle } from "../lib/import/to-song";
import type { BundledSong, ChartParseResult } from "../lib/import/types";
import {
  MAX_CHART_LINE_LENGTH,
  findOverlongChartLines,
} from "../lib/chart/line-length";
import { writeSongIndex } from "../lib/songs/write-song-index";

const execFileAsync = promisify(execFile);
const SONGS_DIR = path.join(process.cwd(), "content/songs");
const URL_CHART_MISSING =
  "That page did not include a readable chord chart. Save the page as HTML, PDF, or Pages, or paste the chart text.";

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  return process.argv[index + 1];
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function pagesText(filePath: string): Promise<string> {
  if (process.platform !== "darwin") {
    throw new Error(PAGES_PREVIEW_MISSING);
  }
  const { stdout } = await execFileAsync("textutil", [
    "-convert",
    "txt",
    "-stdout",
    filePath,
  ]);
  return stdout;
}

async function parseInput(target: string): Promise<ChartParseResult> {
  if (/^https?:\/\//i.test(target)) {
    const page = await fetchImportPage(target);
    const parsed = parseHtmlChart(page.html, {
      sourceLabel: sourceLabelFromUrl(page.url),
      sourceUrl: page.url,
    });
    if (
      !chartHasReadableContent(parsed) ||
      parsed.warnings.some((warning) => warning.includes("chord lines"))
    ) {
      throw new Error(URL_CHART_MISSING);
    }
    return parsed;
  }

  const filePath = path.resolve(target);
  const bytes = new Uint8Array(await readFile(filePath));
  try {
    return await parseChartFile(path.basename(filePath), bytes);
  } catch (error) {
    if (
      filePath.toLowerCase().endsWith(".pages") &&
      error instanceof Error &&
      error.message === PAGES_PREVIEW_MISSING
    ) {
      const parsed = parseChartText(await pagesText(filePath), {
        sourceLabel: path.basename(filePath),
      });
      if (!chartHasReadableContent(parsed)) {
        throw new Error(
          "That Pages file did not contain a readable chord chart.",
        );
      }
      return parsed;
    }
    throw error;
  }
}

async function main(): Promise<void> {
  const target = process.argv[2];
  if (!target || target.startsWith("--")) {
    throw new Error(
      "Usage: pnpm song:import <file-or-url> [--songbook <collectionId>] [--replace]",
    );
  }

  const parsed = await parseInput(target);
  const songbook = argValue("--songbook");
  const slug = slugifySongTitle(parsed.draft.title);
  const filePath = path.join(SONGS_DIR, `${slug}.json`);
  if ((await exists(filePath)) && !hasFlag("--replace")) {
    throw new Error(
      `${slug}.json already exists. Re-run with --replace to update the project file.`,
    );
  }

  const song: BundledSong = {
    id: slug,
    collectionIds: songbook ? [songbook] : [],
    ...parsed.draft,
  };
  await writeFile(filePath, `${JSON.stringify(song, null, 2)}\n`);
  await writeSongIndex();
  if (parsed.warnings.length > 0) {
    for (const warning of parsed.warnings) {
      console.warn(warning);
    }
  }
  for (const line of findOverlongChartLines(song.sections)) {
    const label = line.sectionLabel || "Section";
    console.warn(
      `${label} line ${line.lineIndex + 1} is ${line.length} characters, ${line.overflowBy} over the ${MAX_CHART_LINE_LENGTH}-character chart line limit.`,
    );
  }
  console.log(`Wrote content/songs/${slug}.json`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : URL_IMPORT_FAILED;
  console.error(message);
  process.exitCode = 1;
});
