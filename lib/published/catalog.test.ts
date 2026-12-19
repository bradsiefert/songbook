import { describe, expect, it } from "vitest";
import { applyPublishedKey, songForPublish } from "@/lib/published/catalog";
import type { Song } from "@/lib/library/types";

const song: Song = {
  id: "nine-to-five",
  title: "9 to 5",
  artist: "Dolly Parton",
  collectionIds: ["family-singalong"],
  key: "G",
  originalKey: "F#",
  timeSignature: "4/4",
  bpm: "",
  sourceLabel: "",
  sourceUrl: "",
  sections: [{ id: "verse", label: "[Verse]", lines: ["G", "Line"] }],
  originalSections: [{ id: "verse", label: "[Verse]", lines: ["F#", "Line"] }],
  transposeOffset: 1,
};

describe("published catalog helpers", () => {
  it("stores the original chart when publishing", () => {
    const published = songForPublish(song);
    expect(published.key).toBe("F#");
    expect(published.transposeOffset).toBe(0);
    expect(published.sections[0]?.lines[0]).toBe("F#");
  });

  it("applies the current published key", () => {
    const next = applyPublishedKey(songForPublish(song), {
      key: "G",
      transposeOffset: 1,
    });
    expect(next.key).toBe("G");
    expect(next.sections[0]?.lines[0]).toBe("G");
  });
});
