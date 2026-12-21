import { describe, expect, it } from "vitest";
import { songMatches } from "@/lib/library/search";
import type { Collection, Song } from "@/lib/library/types";

const collections: Collection[] = [
  { id: "family-singalong", name: "Family Songbook" },
];

const song: Song = {
  id: "biscuits",
  title: "Biscuits",
  artist: "Kacey Musgraves",
  collectionIds: ["family-singalong"],
  key: "C",
  originalKey: "C",
  timeSignature: "4/4",
  bpm: "96",
  sourceLabel: "",
  sourceUrl: "",
  youtubeUrl: "",
  appleMusicUrl: "",
  spotifyUrl: "",
  cowboyChords: false,
  capo: 0,
  sections: [{ id: "verse", label: "[Verse]", lines: ["C G", "Line"] }],
  originalSections: [{ id: "verse", label: "[Verse]", lines: ["C G", "Line"] }],
  transposeOffset: 0,
};

describe("songMatches", () => {
  it("matches title, artist, and songbook name", () => {
    expect(songMatches(song, "bisc", collections)).toBe(true);
    expect(songMatches(song, "kacey", collections)).toBe(true);
    expect(songMatches(song, "family", collections)).toBe(true);
  });

  it("returns every song when the query is empty", () => {
    expect(songMatches(song, "  ", collections)).toBe(true);
  });

  it("rejects a miss", () => {
    expect(songMatches(song, "potluck", collections)).toBe(false);
  });
});
