import { describe, expect, it } from "vitest";
import type { Song } from "@/lib/library/types";
import { orderedPublishedSongs } from "@/lib/published/order";

function song(
  id: string,
  collectionIds: string[],
  title = id,
  artist = "",
): Song {
  return {
    id,
    title,
    artist,
    collectionIds,
    key: "C",
    originalKey: "C",
    timeSignature: "4/4",
    bpm: "",
    sourceLabel: "",
    sourceUrl: "",
    youtubeUrl: "",
    appleMusicUrl: "",
    spotifyUrl: "",
    cowboyChords: false,
    capo: 0,
    sections: [],
    originalSections: [],
    transposeOffset: 0,
  };
}

describe("orderedPublishedSongs", () => {
  it("lists each song once in title order", () => {
    const ordered = orderedPublishedSongs({
      songs: [
        song("orphan", [], "Zebra"),
        song("shared", ["family-singalong", "potluck"], "Alpha"),
        song("potluck-only", ["potluck"], "Middle"),
      ],
    });

    expect(ordered.map((item) => item.id)).toEqual([
      "shared",
      "potluck-only",
      "orphan",
    ]);
  });
});
