import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { composeLibrary, draftsFromLibrary } from "@/lib/editor/compose";
import { pruneDrafts } from "@/lib/editor/drafts-model";
import { chartFingerprint } from "@/lib/editor/fingerprint";
import { songFromCatalog } from "@/lib/editor/hydrate";
import { migrateLegacyLibrary } from "@/lib/editor/migrate";
import { unpublishedSongs } from "@/lib/editor/pending";
import type { Catalog, Drafts, EditorPrefs } from "@/lib/editor/types";
import type { BundledSong } from "@/lib/import/types";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
import type { LibraryState, Song } from "@/lib/library/types";
import { bundledSongFromChart } from "@/lib/published/chart-file";
import { readCatalog, writeCatalog } from "@/lib/published/files";
import { hasPublishableChanges } from "@/lib/published/song-publish";

const chart: BundledSong = {
  id: "biscuits",
  title: "Biscuits",
  artist: "Kacey Musgraves",
  collectionIds: ["family-singalong"],
  key: "C",
  timeSignature: "4/4",
  bpm: "",
  sourceLabel: "",
  sourceUrl: "",
  youtubeUrl: "",
  appleMusicUrl: "",
  spotifyUrl: "",
  sections: [{ label: "[Verse]", lines: ["C G", "Line"] }],
};

const catalog: Catalog = {
  collections: [
    { id: "folder-brad", name: "Brad's Songbook" },
    { id: "family-singalong", name: "Family Singalong" },
    { id: "potluck", name: "Potluck Songbook" },
  ],
  songs: [chart],
};

const prefs: EditorPrefs = {
  favoriteIds: [],
  favoritesName: "Favorites",
  selectedSongId: "biscuits",
  views: {},
};

function emptyDrafts(): Drafts {
  return {
    songs: {},
    collections: null,
    deletedSongIds: [],
    migrated: true,
  };
}

function editorSong(overrides: Partial<Song> = {}): Song {
  return {
    ...songFromCatalog(chart),
    ...overrides,
  };
}

describe("chartFingerprint", () => {
  it("ignores favorites, transpose, capo, and section ids", () => {
    const local = editorSong({
      collectionIds: ["family-singalong", FAVORITES_COLLECTION_ID],
      capo: 2,
      transposeOffset: 1,
      key: "D",
      cowboyChords: true,
      sections: [{ id: "other", label: "[Verse]", lines: ["D A", "Line"] }],
      originalSections: [
        { id: "other", label: "[Verse]", lines: ["C G", "Line"] },
      ],
    });
    expect(chartFingerprint(bundledSongFromChart(local))).toBe(
      chartFingerprint(chart),
    );
    expect(hasPublishableChanges(local, chart)).toBe(false);
    expect(unpublishedSongs([local], catalog)).toEqual([]);
  });

  it("treats a lyric or songbook change as unpublished", () => {
    const lyric = editorSong({
      originalSections: [
        { id: "biscuits-s-0", label: "[Verse]", lines: ["C G", "Changed"] },
      ],
      sections: [
        { id: "biscuits-s-0", label: "[Verse]", lines: ["C G", "Changed"] },
      ],
    });
    const moved = editorSong({ collectionIds: ["potluck"] });
    expect(unpublishedSongs([lyric], catalog).map((song) => song.id)).toEqual([
      "biscuits",
    ]);
    expect(unpublishedSongs([moved], catalog).map((song) => song.id)).toEqual([
      "biscuits",
    ]);
  });
});

describe("composeLibrary", () => {
  it("loads catalog songbooks over a stale draft-free list", () => {
    const library = composeLibrary({
      catalog,
      drafts: emptyDrafts(),
      prefs,
    });
    expect(library.collections.map((collection) => collection.id)).toEqual([
      FAVORITES_COLLECTION_ID,
      "folder-brad",
      "family-singalong",
      "potluck",
    ]);
    expect(library.songs[0]?.sections[0]?.id).toBe("biscuits-s-0");
  });

  it("keeps a dirty draft when the catalog file changes", () => {
    const draft = {
      ...chart,
      sections: [{ label: "[Verse]", lines: ["C G", "Draft line"] }],
    };
    const nextCatalog: Catalog = {
      ...catalog,
      songs: [
        {
          ...chart,
          sections: [{ label: "[Verse]", lines: ["C G", "Catalog line"] }],
        },
      ],
    };
    const library = composeLibrary({
      catalog: nextCatalog,
      drafts: { ...emptyDrafts(), songs: { biscuits: draft } },
      prefs,
    });
    expect(library.songs[0]?.originalSections[0]?.lines[1]).toBe("Draft line");
    expect(unpublishedSongs(library.songs, nextCatalog)).toHaveLength(1);
  });

  it("hides a deleted published song until it is restored", () => {
    const library = composeLibrary({
      catalog,
      drafts: { ...emptyDrafts(), deletedSongIds: ["biscuits"] },
      prefs,
    });
    expect(library.songs).toEqual([]);
  });
});

describe("draftsFromLibrary", () => {
  it("records a tombstone when a published song is removed", () => {
    const drafts = draftsFromLibrary(
      {
        collections: composeLibrary({
          catalog,
          drafts: emptyDrafts(),
          prefs,
        }).collections,
        songs: [],
        selectedSongId: null,
      },
      catalog,
      emptyDrafts(),
    );
    expect(drafts.deletedSongIds).toEqual(["biscuits"]);
    expect(drafts.songs).toEqual({});
  });

  it("drops drafts that already match the catalog", () => {
    const pruned = pruneDrafts(
      {
        ...emptyDrafts(),
        songs: { biscuits: chart },
      },
      catalog,
    );
    expect(pruned.songs).toEqual({});
  });
});

describe("migrateLegacyLibrary", () => {
  it("lets the catalog win and keeps only real drafts", () => {
    const matching = editorSong({
      collectionIds: ["family-singalong", FAVORITES_COLLECTION_ID],
      capo: 3,
    });
    const dirty = editorSong({
      title: "Biscuits Live",
    });
    const localOnly: Song = {
      ...editorSong(),
      id: "current-template",
      title: "Song Title",
    };
    const legacy: LibraryState = {
      collections: [
        { id: FAVORITES_COLLECTION_ID, name: "Favorites" },
        { id: "family-singalong", name: "Family Songbook" },
        { id: "potluck", name: "Potluck Songbook" },
      ],
      songs: [matching, localOnly],
      selectedSongId: "biscuits",
    };
    const migrated = migrateLegacyLibrary(legacy, catalog);
    expect(migrated.drafts.songs).toEqual({
      "current-template": bundledSongFromChart(localOnly),
    });
    expect(migrated.drafts.collections).toBeNull();
    expect(migrated.prefs.favoriteIds).toEqual(["biscuits"]);
    expect(migrated.prefs.views.biscuits?.capo).toBe(3);

    const dirtyMigrated = migrateLegacyLibrary(
      { ...legacy, songs: [dirty] },
      catalog,
    );
    expect(dirtyMigrated.drafts.songs.biscuits?.title).toBe("Biscuits Live");

    const library = composeLibrary({
      catalog,
      drafts: migrated.drafts,
      prefs: migrated.prefs,
    });
    expect(library.collections.map((collection) => collection.name)).toEqual([
      "Favorites",
      "Brad's Songbook",
      "Family Singalong",
      "Potluck Songbook",
    ]);
    expect(
      unpublishedSongs(library.songs, catalog).map((song) => song.id),
    ).toEqual(["current-template"]);
  });
});

describe("catalog files", () => {
  it("round-trips a song file and stays published", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "songbook-catalog-"));
    await mkdir(path.join(root, "content/songs"), { recursive: true });
    await writeFile(
      path.join(root, "content/collections.json"),
      `${JSON.stringify(catalog.collections, null, 2)}\n`,
    );
    await writeCatalog(
      { songs: [chart], collections: catalog.collections },
      root,
    );

    const first = await readCatalog(root);
    const second = await readCatalog(root);
    expect(first.songs).toHaveLength(1);
    expect(chartFingerprint(first.songs[0]!)).toBe(
      chartFingerprint(second.songs[0]!),
    );
    const hydrated = songFromCatalog(first.songs[0]!);
    expect(hydrated.sections[0]?.id).toBe(
      songFromCatalog(second.songs[0]!).sections[0]?.id,
    );
    expect(unpublishedSongs([hydrated], first)).toEqual([]);
  });

  it("removes a song file on publish delete and keeps it gone", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "songbook-delete-"));
    await mkdir(path.join(root, "content/songs"), { recursive: true });
    await writeFile(
      path.join(root, "content/collections.json"),
      `${JSON.stringify(catalog.collections, null, 2)}\n`,
    );
    await writeCatalog(
      { songs: [chart], collections: catalog.collections },
      root,
    );
    await writeCatalog({ deletedSongIds: ["biscuits"] }, root);

    const after = await readCatalog(root);
    expect(after.songs).toEqual([]);
    await expect(
      readFile(path.join(root, "content/songs/biscuits.json"), "utf8"),
    ).rejects.toMatchObject({ code: "ENOENT" });

    const reloaded = await readCatalog(root);
    expect(reloaded.songs).toEqual([]);
  });
});

describe("songFromCatalog section ids", () => {
  it("gives every section its own id after a section was deleted", () => {
    const threeSections: BundledSong = {
      ...chart,
      sections: [
        { label: "[Verse]", lines: ["C G", "Line"] },
        { label: "[Chorus]", lines: ["F C", "Line"] },
        { label: "[Bridge]", lines: ["Am G", "Line"] },
      ],
    };
    const published = songFromCatalog(threeSections);
    const withoutFirst: Song = {
      ...published,
      originalSections: published.originalSections.slice(1),
    };

    const restored = songFromCatalog(threeSections, withoutFirst);
    const ids = restored.sections.map((section) => section.id);

    expect(restored.sections.map((section) => section.label)).toEqual([
      "[Verse]",
      "[Chorus]",
      "[Bridge]",
    ]);
    expect(new Set(ids).size).toBe(3);
    expect(restored.originalSections.map((section) => section.id)).toEqual(ids);
  });
});
