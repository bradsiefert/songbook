import { describe, expect, it } from "vitest";
import {
  collectionIdsForNewSong,
  commitOriginalKey,
  removeCollection,
  renameCollection,
  transposeByStep,
  unpublishedSongs,
} from "@/lib/library/ops";
import type { LibraryState, Song } from "@/lib/library/types";

const song: Song = {
  id: "biscuits",
  title: "Biscuits",
  artist: "Kacey Musgraves",
  collectionIds: ["family-singalong"],
  key: "C",
  originalKey: "C",
  timeSignature: "4/4",
  bpm: "",
  sourceLabel: "",
  sourceUrl: "",
  sections: [{ id: "verse", label: "[Verse]", lines: ["C G", "Line"] }],
  originalSections: [{ id: "verse", label: "[Verse]", lines: ["C G", "Line"] }],
  transposeOffset: 0,
};

describe("commitOriginalKey", () => {
  it("bakes the current key and chart as the new original", () => {
    const transposed = transposeByStep(song, 2, "auto");
    const committed = commitOriginalKey(transposed);

    expect(transposed.key).toBe("D");
    expect(committed.key).toBe("D");
    expect(committed.originalKey).toBe("D");
    expect(committed.transposeOffset).toBe(0);
    expect(committed.originalSections[0]?.lines[0]).toBe("D A");
    expect(committed.sections[0]?.lines[0]).toBe("D A");
  });
});

const library: LibraryState = {
  collections: [
    { id: "favorites", name: "Favorites" },
    { id: "family-singalong", name: "Family Songbook" },
  ],
  songs: [song],
  selectedSongId: song.id,
};

describe("renameCollection", () => {
  it("updates the songbook name", () => {
    const renamed = renameCollection(
      library,
      "family-singalong",
      "  Sunday Songs  ",
    );
    expect(renamed.collections[1]?.name).toBe("Sunday Songs");
  });
});

describe("removeCollection", () => {
  it("removes the songbook and unassigns its songs", () => {
    const next = removeCollection(library, "family-singalong");
    expect(next.collections.map((collection) => collection.id)).toEqual([
      "favorites",
    ]);
    expect(next.songs[0]?.collectionIds).toEqual([]);
    expect(next.songs).toHaveLength(1);
  });

  it("keeps Favorites", () => {
    expect(removeCollection(library, "favorites")).toEqual(library);
  });

  it("keeps Unpublished", () => {
    expect(removeCollection(library, "unpublished")).toEqual(library);
  });
});

describe("unpublishedSongs", () => {
  it("keeps songs that are not published", () => {
    const draft = { ...song, id: "draft", title: "Draft" };
    expect(unpublishedSongs([song, draft], ["biscuits"])).toEqual([draft]);
  });
});

describe("collectionIdsForNewSong", () => {
  it("leaves a new song out of Unpublished", () => {
    expect(collectionIdsForNewSong("unpublished")).toEqual([]);
    expect(collectionIdsForNewSong("family-singalong")).toEqual([
      "family-singalong",
    ]);
  });
});
