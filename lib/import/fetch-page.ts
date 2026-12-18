import { lookup } from "node:dns/promises";
import { isBlockedIp, parseImportUrl } from "@/lib/import/url-guard";

const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 5;
const USER_AGENT = "SongbookChartImport/1.0";

export const URL_IMPORT_FAILED =
  "That page could not be read. Save the page as HTML, PDF, or Pages and import the file.";

async function assertPublicHost(url: URL): Promise<void> {
  parseImportUrl(url.toString());
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const records = await lookup(host, { all: true });
  if (
    records.length === 0 ||
    records.some((record) => isBlockedIp(record.address))
  ) {
    throw new Error("That address cannot be imported.");
  }
}

function isHtmlOrText(contentType: string): boolean {
  const type = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  return (
    type === "text/html" ||
    type === "application/xhtml+xml" ||
    type === "text/plain" ||
    type === ""
  );
}

async function readLimited(response: Response): Promise<string> {
  const length = Number(response.headers.get("content-length") ?? "0");
  if (length > MAX_BYTES) {
    throw new Error("That page is too large to import.");
  }
  const buffer = new Uint8Array(await response.arrayBuffer());
  if (buffer.byteLength > MAX_BYTES) {
    throw new Error("That page is too large to import.");
  }
  return new TextDecoder().decode(buffer);
}

export async function fetchImportPage(
  rawUrl: string,
): Promise<{ url: string; html: string; contentType: string }> {
  let current = parseImportUrl(rawUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertPublicHost(current);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
          "User-Agent": USER_AGENT,
        },
      });
    } catch {
      throw new Error(URL_IMPORT_FAILED);
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        throw new Error(URL_IMPORT_FAILED);
      }
      current = parseImportUrl(new URL(location, current).toString());
      continue;
    }

    if (!response.ok) {
      throw new Error(URL_IMPORT_FAILED);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!isHtmlOrText(contentType)) {
      throw new Error(
        "That URL did not return a web page. Import a saved HTML page, PDF, or Pages file instead.",
      );
    }

    const html = await readLimited(response);
    if (!html.trim()) {
      throw new Error(URL_IMPORT_FAILED);
    }
    return { url: current.toString(), html, contentType };
  }

  throw new Error("That URL redirected too many times.");
}
