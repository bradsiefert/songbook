import { describe, expect, it } from "vitest";
import {
  capoMetaText,
  collectionIdsForNewSong,
  commitOriginalKey,
  commitSongEdits,
  soundingLineFromCapo,
  removeCollection,
  renameCollection,
  reorderSongbooks,
  transposeByStep,
  transposeToKey,
  viewSections,
} from "@/lib/library/ops";
import { unpublishedSongs } from "@/lib/editor/pending";
import { bundledSongFromChart } from "@/lib/published/chart-file";
import { SONG_DETAIL_DEFAULTS } from "@/lib/library/song-defaults";
import type { LibraryState, Song } from "@/lib/library/types";
import type { Catalog } from "@/lib/editor/types";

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
  ...SONG_DETAIL_DEFAULTS,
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

describe("reorderSongbooks", () => {
  const withSongbooks: LibraryState = {
    ...library,
    collections: [
      { id: "favorites", name: "Favorites" },
      { id: "family-singalong", name: "Family Songbook" },
      { id: "potluck", name: "Potluck Songbook" },
      { id: "folder-jam", name: "Jam Night" },
    ],
  };

  it("reorders songbooks and keeps Favorites first", () => {
    const next = reorderSongbooks(withSongbooks, [
      "folder-jam",
      "potluck",
      "family-singalong",
    ]);
    expect(next.collections.map((collection) => collection.id)).toEqual([
      "favorites",
      "folder-jam",
      "potluck",
      "family-singalong",
    ]);
  });

  it("ignores incomplete id lists", () => {
    expect(reorderSongbooks(withSongbooks, ["potluck"])).toEqual(withSongbooks);
  });

  it("ignores unknown ids", () => {
    expect(
      reorderSongbooks(withSongbooks, [
        "family-singalong",
        "potluck",
        "missing",
      ]),
    ).toEqual(withSongbooks);
  });
});

describe("unpublishedSongs", () => {
  const catalog: Catalog = {
    collections: [{ id: "family-singalong", name: "Family Songbook" }],
    songs: [bundledSongFromChart(song)],
  };

  it("keeps songs that are not published", () => {
    const draft = { ...song, id: "draft", title: "Draft" };
    expect(unpublishedSongs([song, draft], catalog)).toEqual([draft]);
  });

  it("keeps published songs with local chart changes", () => {
    const edited = {
      ...song,
      originalSections: [
        { id: "verse", label: "[Verse]", lines: ["C G", "Changed"] },
      ],
      sections: [{ id: "verse", label: "[Verse]", lines: ["C G", "Changed"] }],
    };
    expect(unpublishedSongs([edited], catalog)).toEqual([edited]);
  });

  it("drops published songs that match the catalog", () => {
    expect(unpublishedSongs([song], catalog)).toEqual([]);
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

describe("viewSections", () => {
  it("simplifies cowboy chords and then writes capo shapes", () => {
    const viewed = viewSections({
      ...song,
      key: "A",
      cowboyChords: true,
      capo: 2,
      sections: [
        { id: "verse", label: "[Verse]", lines: ["Amaj7  E/G#", "Line"] },
      ],
    });
    expect(viewed[0]?.lines[0]).toBe("G      D");
    expect(
      capoMetaText({
        ...song,
        key: "A",
        capo: 2,
      }),
    ).toBe("Capo 2 · Sounds in A · Play G");
  });

  it("can skip cowboy simplification", () => {
    const viewed = viewSections(
      {
        ...song,
        cowboyChords: true,
        sections: [
          { id: "verse", label: "[Verse]", lines: ["Am7 G/B", "Line"] },
        ],
      },
      { cowboyChords: false },
    );
    expect(viewed[0]?.lines[0]).toBe("Am7 G/B");
  });

  it("keeps cowboy chords sounding while editing", () => {
    const viewed = viewSections(
      {
        ...song,
        cowboyChords: true,
        sections: [
          { id: "verse", label: "[Verse]", lines: ["Am7 G/B", "Line"] },
        ],
      },
      { editing: true },
    );
    expect(viewed[0]?.lines[0]).toBe("Am7 G/B");
  });

  it("writes capo shapes while editing", () => {
    const edited = {
      ...song,
      key: "A",
      cowboyChords: true,
      capo: 2,
      sections: [
        { id: "verse", label: "[Verse]", lines: ["A E", "Line"] },
      ],
    };
    const viewed = viewSections(edited, { editing: true });
    expect(viewed[0]?.lines[0]).toBe("G D");
    expect(soundingLineFromCapo("G D", edited)).toBe("A E");
  });
});

describe("soundingLineFromCapo", () => {
  it("spells the stored chords in the sounding key", () => {
    const flatKey: Song = { ...song, key: "Bb", originalKey: "Bb", capo: 3 };
    expect(soundingLineFromCapo("G   C   D", flatKey)).toBe("Bb  Eb  F");
  });
});

describe("commitSongEdits", () => {
  const lines = (chords: string) => [
    { id: "verse", label: "[Verse]", lines: [chords, "Line"] },
  ];

  it("keeps the chords shown when the key is retyped on a transposed chart", () => {
    const transposed = transposeByStep(
      { ...song, sections: lines("C  F  G"), originalSections: lines("C  F  G") },
      2,
      "auto",
    );
    expect(transposed.sections[0]?.lines[0]).toBe("D  G  A");

    const saved = commitSongEdits(transposed, { ...transposed, key: "Dm" });

    expect(saved.key).toBe("Dm");
    expect(saved.originalKey).toBe("Dm");
    expect(saved.transposeOffset).toBe(0);
    expect(saved.sections[0]?.lines[0]).toBe("D  G  A");
    expect(saved.originalSections[0]?.lines[0]).toBe("D  G  A");
  });

  it("writes chord edits back to the original key when the key is unchanged", () => {
    const transposed = transposeByStep(song, 2, "auto");
    const saved = commitSongEdits(transposed, {
      ...transposed,
      sections: lines("D  G  A"),
    });

    expect(saved.originalKey).toBe("C");
    expect(saved.transposeOffset).toBe(2);
    expect(saved.originalSections[0]?.lines[0]).toBe("C  F  G");
  });
});

describe("transposeToKey", () => {
  it("keeps a minor song minor when a major key name is picked", () => {
    const minor: Song = {
      ...song,
      key: "Em",
      originalKey: "Em",
      sections: [{ id: "verse", label: "[Verse]", lines: ["Em  Am  B7"] }],
      originalSections: [
        { id: "verse", label: "[Verse]", lines: ["Em  Am  B7"] },
      ],
    };
    const moved = transposeToKey(minor, "G", "auto");

    expect(moved.key).toBe("Gm");
    expect(moved.sections[0]?.lines[0]).toBe("Gm  Cm  D7");
  });

  it("uses the picked name for a major song", () => {
    expect(transposeToKey(song, "Eb", "auto").key).toBe("Eb");
    expect(transposeToKey(song, "D", "auto").key).toBe("D");
    expect(transposeToKey(song, "F#", "auto").key).toBe("F#");
    expect(transposeToKey(song, "Gb", "auto").key).toBe("Gb");
    expect(transposeToKey(song, "F#", "flat").key).toBe("Gb");
  });
});
