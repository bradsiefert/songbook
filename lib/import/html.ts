import { isChordLine, isChordToken } from "@/lib/chords/parse";
import { parseChartText } from "@/lib/import/chart-text";
import type { ChartParseOptions, ChartParseResult } from "@/lib/import/types";

const BLOCK_TAGS = new Set([
  "address",
  "article",
  "aside",
  "blockquote",
  "br",
  "div",
  "dl",
  "dt",
  "dd",
  "figcaption",
  "figure",
  "footer",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hr",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "table",
  "tr",
  "ul",
]);

const SKIP_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "svg",
  "template",
  "iframe",
  "object",
  "head",
]);

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 10)),
    );
}

function attr(tag: string, name: string): string {
  const match = new RegExp(
    `${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i",
  ).exec(tag);
  return decodeEntities(match?.[2] ?? match?.[3] ?? match?.[4] ?? "");
}

function tagName(tag: string): string {
  return /^<\/?\s*([a-z0-9-]+)/i.exec(tag)?.[1]?.toLowerCase() ?? "";
}

function isChordSpan(openTag: string, text: string): boolean {
  const className = attr(openTag, "class");
  const dataName = attr(openTag, "data-name") || attr(openTag, "data-chord");
  if (dataName && isChordToken(dataName)) {
    return true;
  }
  return /chord/i.test(className) && isChordToken(text.trim());
}

function stripTagsKeepingText(html: string, preserveSpace: boolean): string {
  let output = "";
  let index = 0;
  const lower = html.toLowerCase();

  while (index < html.length) {
    if (html.startsWith("<!--", index)) {
      const end = html.indexOf("-->", index + 4);
      index = end === -1 ? html.length : end + 3;
      continue;
    }

    if (html[index] === "<") {
      const end = html.indexOf(">", index + 1);
      if (end === -1) {
        break;
      }
      const raw = html.slice(index, end + 1);
      const name = tagName(raw);
      const closing = raw.startsWith("</");
      if (!closing && SKIP_TAGS.has(name)) {
        const close = lower.indexOf(`</${name}`, end + 1);
        index = close === -1 ? html.length : html.indexOf(">", close) + 1;
        continue;
      }
      if (name === "br" || (closing && BLOCK_TAGS.has(name))) {
        if (!output.endsWith("\n")) {
          output += "\n";
        }
      } else if (
        !closing &&
        BLOCK_TAGS.has(name) &&
        output &&
        !output.endsWith("\n")
      ) {
        output += "\n";
      }
      index = end + 1;
      continue;
    }

    const next = html.indexOf("<", index);
    const text = html.slice(index, next === -1 ? html.length : next);
    const decoded = decodeEntities(text);
    output += preserveSpace ? decoded : decoded.replace(/[ \t]+/g, " ");
    index = next === -1 ? html.length : next;
  }

  return output.replace(/\u00a0/g, " ");
}

function extractPreBlocks(html: string): string[] {
  const blocks: string[] = [];
  const pattern = /<pre\b[^>]*>([\s\S]*?)<\/pre>/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    blocks.push(stripTagsKeepingText(match[1] ?? "", true));
  }
  return blocks;
}

function rewriteChordSpans(html: string): string {
  return html.replace(
    /<(span|b|strong|a|em)\b([^>]*)>([\s\S]*?)<\/\1>/gi,
    (full, _tag: string, attrs: string, inner: string) => {
      const text = stripTagsKeepingText(inner, true).replace(/\n/g, "").trim();
      if (isChordSpan(`<span ${attrs}>`, text)) {
        return text;
      }
      return full;
    },
  );
}

function scoreChartText(text: string): number {
  const lines = text.split("\n");
  const chordLines = lines.filter((line) => isChordLine(line)).length;
  return chordLines * 10 + Math.min(lines.length, 40);
}

function firstMatch(html: string, pattern: RegExp): string {
  const match = pattern.exec(html);
  if (!match?.[1]) {
    return "";
  }
  return stripTagsKeepingText(match[1], false).replace(/\s+/g, " ").trim();
}

function documentLead(html: string): string {
  const heading =
    firstMatch(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i) ||
    firstMatch(html, /<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const body = stripTagsKeepingText(html, false);
  const meta = body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) =>
      /^(?:artist|songwriter|by|key|tempo|bpm|time(?:\s*signature)?)\s*[:\-]/i.test(
        line,
      ),
    );
  return [heading, ...meta].filter(Boolean).join("\n");
}

export function extractHtmlChartText(html: string): string {
  const rewritten = rewriteChordSpans(html);
  const preBlocks = extractPreBlocks(rewritten).filter(
    (text) => text.trim() !== "",
  );
  const preWithChords = preBlocks.filter((text) =>
    text.split("\n").some((line) => isChordLine(line)),
  );
  const candidates = (
    preWithChords.length > 0
      ? preWithChords
      : [...preBlocks, stripTagsKeepingText(rewritten, true)]
  ).filter((text) => text.trim() !== "");

  if (candidates.length === 0) {
    return "";
  }

  const best = candidates.reduce((winner, candidate) =>
    scoreChartText(candidate) > scoreChartText(winner) ? candidate : winner,
  );
  const lead = documentLead(rewritten);
  if (!lead || best.includes(lead.split("\n")[0] ?? "")) {
    return best;
  }
  return `${lead}\n\n${best}`;
}

export function parseHtmlChart(
  html: string,
  options: ChartParseOptions = {},
): ChartParseResult {
  return parseChartText(extractHtmlChartText(html), options);
}

export function htmlLooksLikeChart(html: string): boolean {
  return parseHtmlChart(html).draft.sections.some((section) =>
    section.lines.some((line) => isChordLine(line)),
  );
}
