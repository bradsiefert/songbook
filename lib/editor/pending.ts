import { bundledSongFromChart } from "@/lib/published/chart-file";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import { chartFingerprint, collectionsMatch } from "@/lib/editor/fingerprint";
import { catalogSongsById } from "@/lib/editor/drafts-model";
import type { Catalog } from "@/lib/editor/types";

export function unpublishedSongs(songs: Song[], catalog: Catalog): Song[] {
  const published = catalogSongsById(catalog);
  return songs.filter((song) => {
    const chart = published[song.id];
    if (!chart) {
      return true;
    }
    return (
      chartFingerprint(bundledSongFromChart(song)) !== chartFingerprint(chart)
    );
  });
}

export function hasUnpublishedSong(song: Song, catalog: Catalog): boolean {
  return unpublishedSongs([song], catalog).length > 0;
}

export function songbooksChanged(
  collections: Collection[],
  catalog: Catalog,
): boolean {
  const songbooks = collections.filter(
    (collection) => collection.id !== FAVORITES_COLLECTION_ID,
  );
  return !collectionsMatch(songbooks, catalog.collections);
}

export function pendingDeletedSongs(
  songs: Song[],
  catalog: Catalog,
): Catalog["songs"] {
  const live = new Set(songs.map((song) => song.id));
  return catalog.songs.filter((song) => !live.has(song.id));
}

export function hasPendingCatalogWork(
  songs: Song[],
  collections: Collection[],
  catalog: Catalog,
): boolean {
  return (
    unpublishedSongs(songs, catalog).length > 0 ||
    songbooksChanged(collections, catalog) ||
    pendingDeletedSongs(songs, catalog).length > 0
  );
}
