import { describe, expect, it } from "vitest";
import {
  librarySongsMatchingQuery,
  songsInEditorView,
} from "@/lib/library/visible-songs";
import { stepSongId } from "@/lib/library/step-song";
import type { Collection, Song } from "@/lib/library/types";

const collections: Collection[] = [
  { id: "favorites", name: "Favorites" },
  { id: "family-singalong", name: "Family Songbook" },
];

function song(
  id: string,
  collectionIds: string[],
  title = id,
): Song {
  return {
    id,
    title,
    artist: "Artist",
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
    sections: [{ id: "verse", label: "[Verse]", lines: ["C"] }],
    originalSections: [{ id: "verse", label: "[Verse]", lines: ["C"] }],
    transposeOffset: 0,
  };
}

const songs = [
  song("alpha", ["family-singalong", "favorites"], "Alpha"),
  song("bravo", ["family-singalong"], "Bravo"),
  song("charlie", [], "Charlie"),
];

const publishedById = {
  alpha: songs[0]!,
};

describe("librarySongsMatchingQuery", () => {
  it("filters by title and unpublished searches", () => {
    expect(
      librarySongsMatchingQuery(
        songs,
        "alp",
        collections,
        publishedById,
        true,
      ).map((item) => item.id),
    ).toEqual(["alpha"]);
    expect(
      librarySongsMatchingQuery(
        songs,
        "unpublished",
        collections,
        publishedById,
        true,
      ).map((item) => item.id),
    ).toEqual(["bravo", "charlie"]);
  });

  it("includes published songs with local changes in unpublished search", () => {
    const editedAlpha = {
      ...songs[0]!,
      originalSections: [
        { id: "verse", label: "[Verse]", lines: ["C", "Changed"] },
      ],
      sections: [{ id: "verse", label: "[Verse]", lines: ["C", "Changed"] }],
    };
    expect(
      librarySongsMatchingQuery(
        [editedAlpha, songs[1]!, songs[2]!],
        "unpublished",
        collections,
        publishedById,
        true,
      ).map((item) => item.id),
    ).toEqual(["alpha", "bravo", "charlie"]);
  });
});

describe("songsInEditorView", () => {
  it("returns the active songbook, favorites, or unpublished songs", () => {
    expect(
      songsInEditorView(songs, "family-singalong", publishedById, true).map(
        (item) => item.id,
      ),
    ).toEqual(["alpha", "bravo"]);
    expect(
      songsInEditorView(songs, "favorites", publishedById, true).map(
        (item) => item.id,
      ),
    ).toEqual(["alpha"]);
    expect(
      songsInEditorView(songs, "unpublished", publishedById, true).map(
        (item) => item.id,
      ),
    ).toEqual(["bravo", "charlie"]);
  });

  it("includes published songs with local changes in unpublished", () => {
    const editedAlpha = {
      ...songs[0]!,
      originalSections: [
        { id: "verse", label: "[Verse]", lines: ["C", "Changed"] },
      ],
      sections: [{ id: "verse", label: "[Verse]", lines: ["C", "Changed"] }],
    };
    expect(
      songsInEditorView(
        [editedAlpha, songs[1]!, songs[2]!],
        "unpublished",
        publishedById,
        true,
      ).map((item) => item.id),
    ).toEqual(["alpha", "bravo", "charlie"]);
  });
});

describe("stepSongId", () => {
  it("steps through the list and stops at the ends", () => {
    expect(stepSongId(songs, "bravo", 1)).toBe("charlie");
    expect(stepSongId(songs, "bravo", -1)).toBe("alpha");
    expect(stepSongId(songs, "charlie", 1)).toBe("charlie");
    expect(stepSongId(songs, null, 1)).toBe("alpha");
    expect(stepSongId(songs, null, -1)).toBe("charlie");
  });
});
