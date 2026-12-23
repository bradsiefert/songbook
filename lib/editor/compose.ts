import { bundledSongFromChart } from "@/lib/published/chart-file";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
import type { Collection, LibraryState, Song } from "@/lib/library/types";
import { chartFingerprint, collectionsMatch } from "@/lib/editor/fingerprint";
import {
  applyFavorite,
  applySongView,
  songFromCatalog,
} from "@/lib/editor/hydrate";
import { catalogSongsById } from "@/lib/editor/drafts-model";
import type {
  Catalog,
  Drafts,
  EditorPrefs,
  SongViewPrefs,
} from "@/lib/editor/types";

const DEFAULT_FAVORITES_NAME = "Favorites";

export function emptyPrefs(): EditorPrefs {
  return {
    favoriteIds: [],
    favoritesName: DEFAULT_FAVORITES_NAME,
    selectedSongId: null,
    views: {},
  };
}

export function editorCollections(
  catalog: Catalog,
  drafts: Drafts,
  prefs: EditorPrefs,
): Collection[] {
  const songbooks = drafts.collections ?? catalog.collections;
  return [
    {
      id: FAVORITES_COLLECTION_ID,
      name: prefs.favoritesName.trim() || DEFAULT_FAVORITES_NAME,
    },
    ...songbooks.map((collection) => ({ ...collection })),
  ];
}

function viewFromSong(song: Song): SongViewPrefs | null {
  if (
    song.transposeOffset === 0 &&
    song.capo === 0 &&
    song.cowboyChords === false
  ) {
    return null;
  }
  return {
    transposeOffset: song.transposeOffset,
    capo: song.capo,
    cowboyChords: song.cowboyChords,
  };
}

export function prefsFromLibrary(
  library: LibraryState,
  previous: EditorPrefs,
): EditorPrefs {
  const favorites = library.collections.find(
    (collection) => collection.id === FAVORITES_COLLECTION_ID,
  );
  const views: Record<string, SongViewPrefs> = {};
  const favoriteIds: string[] = [];
  for (const song of library.songs) {
    if (song.collectionIds.includes(FAVORITES_COLLECTION_ID)) {
      favoriteIds.push(song.id);
    }
    const view = viewFromSong(song);
    if (view) {
      views[song.id] = view;
    }
  }
  return {
    favoriteIds,
    favoritesName:
      favorites?.name.trim() ||
      previous.favoritesName ||
      DEFAULT_FAVORITES_NAME,
    selectedSongId: library.selectedSongId,
    views,
  };
}

export function draftsFromLibrary(
  library: LibraryState,
  catalog: Catalog,
  previous: Drafts,
): Drafts {
  const catalogById = catalogSongsById(catalog);
  const libraryIds = new Set(library.songs.map((song) => song.id));
  const songs: Record<string, ReturnType<typeof bundledSongFromChart>> = {};

  for (const song of library.songs) {
    const chart = bundledSongFromChart(song);
    const published = catalogById[song.id];
    if (!published || chartFingerprint(chart) !== chartFingerprint(published)) {
      songs[song.id] = chart;
    }
  }

  const deletedSongIds = catalog.songs
    .map((song) => song.id)
    .filter((id) => !libraryIds.has(id));

  const songbooks = library.collections.filter(
    (collection) => collection.id !== FAVORITES_COLLECTION_ID,
  );
  const collections = collectionsMatch(songbooks, catalog.collections)
    ? null
    : songbooks.map((collection) => ({ ...collection }));

  return {
    songs,
    collections,
    deletedSongIds,
    migrated: previous.migrated,
  };
}

export function composeLibrary(input: {
  catalog: Catalog;
  drafts: Drafts;
  prefs: EditorPrefs;
  previousSongs?: readonly Song[];
}): LibraryState {
  const catalogById = catalogSongsById(input.catalog);
  const deleted = new Set(input.drafts.deletedSongIds);
  const previousById = new Map(
    (input.previousSongs ?? []).map((song) => [song.id, song]),
  );
  const ids = new Set<string>([
    ...input.catalog.songs.map((song) => song.id),
    ...Object.keys(input.drafts.songs),
  ]);

  const songs: Song[] = [];
  for (const id of ids) {
    if (deleted.has(id)) {
      continue;
    }
    const source = input.drafts.songs[id] ?? catalogById[id];
    if (!source) {
      continue;
    }
    const hydrated = songFromCatalog(source, previousById.get(id));
    const withView = applySongView(hydrated, input.prefs.views[id]);
    songs.push(applyFavorite(withView, input.prefs.favoriteIds.includes(id)));
  }

  songs.sort((left, right) => {
    const titleOrder = left.title.localeCompare(right.title, undefined, {
      numeric: true,
      sensitivity: "base",
    });
    if (titleOrder !== 0) {
      return titleOrder;
    }
    return left.id.localeCompare(right.id);
  });

  const selectedSongId =
    input.prefs.selectedSongId &&
    songs.some((song) => song.id === input.prefs.selectedSongId)
      ? input.prefs.selectedSongId
      : (songs[0]?.id ?? null);

  return {
    collections: editorCollections(input.catalog, input.drafts, input.prefs),
    songs,
    selectedSongId,
  };
}

export function publishedSongsById(catalog: Catalog): Record<string, Song> {
  return Object.fromEntries(
    catalog.songs.map((song) => [song.id, songFromCatalog(song)]),
  );
}
