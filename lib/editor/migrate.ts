import { bundledSongFromChart } from "@/lib/published/chart-file";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
import { migrateLibrary } from "@/lib/library/storage";
import type { LibraryState } from "@/lib/library/types";
import { chartFingerprint } from "@/lib/editor/fingerprint";
import { catalogSongsById, emptyDrafts } from "@/lib/editor/drafts-model";
import { emptyPrefs } from "@/lib/editor/compose";
import type { Catalog, Drafts, EditorPrefs } from "@/lib/editor/types";

export const LEGACY_LIBRARY_STORAGE_KEY = "brad-os-song-library";

export function migrateLegacyLibrary(
  legacy: LibraryState,
  catalog: Catalog,
): { drafts: Drafts; prefs: EditorPrefs } {
  const catalogById = catalogSongsById(catalog);
  const songs: Drafts["songs"] = {};
  const favoriteIds: string[] = [];
  const views: EditorPrefs["views"] = {};

  for (const song of legacy.songs) {
    if (song.collectionIds.includes(FAVORITES_COLLECTION_ID)) {
      favoriteIds.push(song.id);
    }
    if (song.transposeOffset !== 0 || song.capo !== 0 || song.cowboyChords) {
      views[song.id] = {
        transposeOffset: song.transposeOffset,
        capo: song.capo,
        cowboyChords: song.cowboyChords,
      };
    }

    const chart = bundledSongFromChart(song);
    const published = catalogById[song.id];
    if (!published || chartFingerprint(chart) !== chartFingerprint(published)) {
      songs[song.id] = chart;
    }
  }

  const favorites = legacy.collections.find(
    (collection) => collection.id === FAVORITES_COLLECTION_ID,
  );

  return {
    drafts: {
      ...emptyDrafts(),
      songs,
      migrated: true,
    },
    prefs: {
      ...emptyPrefs(),
      favoriteIds,
      favoritesName: favorites?.name.trim() || "Favorites",
      selectedSongId: legacy.selectedSongId,
      views,
    },
  };
}

export function readLegacyLibrary(): LibraryState | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(LEGACY_LIBRARY_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    if ("state" in parsed) {
      return migrateLibrary((parsed as { state: unknown }).state);
    }
    return migrateLibrary(parsed);
  } catch {
    return null;
  }
}
