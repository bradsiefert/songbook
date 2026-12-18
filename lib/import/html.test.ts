import { describe, expect, it } from "vitest";
import { extractHtmlChartText, parseHtmlChart } from "@/lib/import/html";

const PAGE = `<!doctype html>
<html>
  <head><title>Ignore</title><style>.x{}</style></head>
  <body>
    <h1>Amazing Grace</h1>
    <p>Artist: Traditional</p>
    <p>Key: G</p>
    <pre>
[Verse]
G              C        G
Amazing grace how sweet the sound
    </pre>
    <script>window.chart = "nope"</script>
  </body>
</html>`;

const INLINE = `<html><body>
<p>[G]Amazing [C]grace how sweet the sound</p>
</body></html>`;

describe("parseHtmlChart", () => {
  it("reads a saved chord page and ignores scripts", () => {
    const text = extractHtmlChartText(PAGE);
    expect(text).toContain("Amazing grace");
    expect(text).not.toContain("window.chart");

    const result = parseHtmlChart(PAGE);
    expect(result.draft.title).toBe("Amazing Grace");
    expect(result.draft.artist).toBe("Traditional");
    expect(result.draft.key).toBe("G");
    expect(result.draft.sections[0]?.label).toBe("[Verse]");
    expect(result.draft.sections[0]?.lines).toContain(
      "G              C        G",
    );
  });

  it("expands inline chords from HTML", () => {
    const result = parseHtmlChart(INLINE, { title: "Amazing Grace" });
    expect(result.draft.sections[0]?.lines).toEqual([
      "G       C",
      "Amazing grace how sweet the sound",
    ]);
  });
});
