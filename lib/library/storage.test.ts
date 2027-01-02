import { describe, expect, it } from "vitest";
import { BUNDLED_SONGS } from "@/content/songs";
import { songFromCatalog } from "@/lib/editor/hydrate";
import { SEED_COLLECTIONS } from "@/lib/library/seed";
import { migrateLibrary } from "@/lib/library/storage";
import type { LibraryState } from "@/lib/library/types";

function catalogLibrary(): LibraryState {
  const songs = BUNDLED_SONGS.map((song) => songFromCatalog(song));
  return {
    collections: SEED_COLLECTIONS.map((collection) => ({ ...collection })),
    songs,
    selectedSongId: songs[0]?.id ?? null,
  };
}

describe("migrateLibrary", () => {
  it("turns a single collectionId into collectionIds", () => {
    const migrated = migrateLibrary({
      collections: [{ id: "family-singalong", name: "Family Singalong" }],
      songs: [
        {
          id: "song-1",
          title: "Biscuits",
          artist: "Sample chart",
          collectionId: "family-singalong",
          key: "C",
          originalKey: "C",
          timeSignature: "4/4",
          bpm: "96",
          sourceLabel: "Sample Chart",
          sourceUrl: "https://example.com",
          sections: [],
          originalSections: [],
          transposeOffset: 0,
        },
      ],
      selectedSongId: "song-1",
    });

    expect(migrated?.collections).toEqual([
      { id: "favorites", name: "Favorites" },
      { id: "family-singalong", name: "Family Singalong" },
      { id: "potluck", name: "Potluck Songbook" },
    ]);
    expect(migrated?.songs[0]?.collectionIds).toEqual(["family-singalong"]);
    expect(migrated?.songs[0]).not.toHaveProperty("collectionId");
    expect(migrated?.songs[0]?.cowboyChords).toBe(false);
    expect(migrated?.songs[0]?.capo).toBe(0);
    expect(migrated?.songs[0]?.youtubeUrl).toBe("");
    expect(migrated?.songs[0]?.appleMusicUrl).toBe("");
    expect(migrated?.songs[0]?.spotifyUrl).toBe("");
  });

  it("fills song detail defaults on a version 2 library", () => {
    const migrated = migrateLibrary({
      collections: [{ id: "family-singalong", name: "Family Songbook" }],
      songs: [
        {
          id: "song-1",
          title: "Biscuits",
          artist: "Sample chart",
          collectionIds: ["family-singalong"],
          key: "C",
          originalKey: "C",
          timeSignature: "4/4",
          bpm: "96",
          sourceLabel: "Sample Chart",
          sourceUrl: "https://example.com",
          sections: [],
          originalSections: [],
          transposeOffset: 0,
        },
      ],
      selectedSongId: "song-1",
    });

    expect(migrated?.songs[0]).toMatchObject({
      cowboyChords: false,
      capo: 0,
      youtubeUrl: "",
      appleMusicUrl: "",
      spotifyUrl: "",
    });
  });

  it("keeps an already migrated library", () => {
    const seed = catalogLibrary();
    const migrated = migrateLibrary(seed);
    expect(migrated?.songs.map((song) => song.id)).toEqual(
      seed.songs.map((song) => song.id),
    );
    expect(
      migrated?.songs.find((song) => song.id === "biscuits")?.collectionIds,
    ).toEqual(["family-singalong"]);
  });

  it("does not restore a deleted Potluck Songbook", () => {
    const seed = catalogLibrary();
    const migrated = migrateLibrary({
      ...seed,
      collections: seed.collections.filter(
        (collection) => collection.id !== "potluck",
      ),
    });
    expect(
      migrated?.collections.some((collection) => collection.id === "potluck"),
    ).toBe(false);
  });
});
