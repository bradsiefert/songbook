import { describe, expect, it } from "vitest";
import type { Song } from "@/lib/library/types";
import {
  groupPublishedSongsByLetter,
  neighborSongs,
  orderedPublishedSongs,
  songIndexLetter,
} from "@/lib/published/order";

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
      collections: [
        { id: "family-singalong", name: "Family Songbook" },
        { id: "potluck", name: "Potluck" },
      ],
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

describe("songIndexLetter", () => {
  it("groups letters, numbers, and other titles", () => {
    expect(songIndexLetter("Biscuits")).toBe("B");
    expect(songIndexLetter("élan")).toBe("E");
    expect(songIndexLetter("9 to 5")).toBe("0–9");
    expect(songIndexLetter("…And Then")).toBe("#");
  });
});

describe("groupPublishedSongsByLetter", () => {
  it("keeps sorted songs in letter groups", () => {
    const groups = groupPublishedSongsByLetter([
      song("nine", [], "9 to 5"),
      song("alpha", [], "Alpha"),
      song("another", [], "Another"),
    ]);

    expect(groups.map((group) => group.letter)).toEqual(["0–9", "A"]);
    expect(groups[1]?.songs.map((item) => item.id)).toEqual([
      "alpha",
      "another",
    ]);
  });
});

describe("neighborSongs", () => {
  it("returns previous and next songs in list order", () => {
    const songs = [song("a", []), song("b", []), song("c", [])];
    expect(neighborSongs(songs, "b")).toEqual({
      previous: songs[0],
      next: songs[2],
    });
    expect(neighborSongs(songs, "a").previous).toBeNull();
    expect(neighborSongs(songs, "c").next).toBeNull();
  });
});
