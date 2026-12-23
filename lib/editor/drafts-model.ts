import type { BundledSong } from "@/lib/import/types";
import type { Collection } from "@/lib/library/types";
import { chartFingerprint, collectionsMatch } from "@/lib/editor/fingerprint";
import type { Catalog, Drafts } from "@/lib/editor/types";
import { publicCollections } from "@/lib/published/chart-file";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function isCollection(value: unknown): value is Collection {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string"
  );
}

function isBundledSong(value: unknown): value is BundledSong {
  if (!isRecord(value) || typeof value.id !== "string") {
    return false;
  }
  return (
    typeof value.title === "string" &&
    typeof value.artist === "string" &&
    isStringArray(value.collectionIds) &&
    typeof value.key === "string" &&
    typeof value.timeSignature === "string" &&
    typeof value.bpm === "string" &&
    typeof value.sourceLabel === "string" &&
    typeof value.sourceUrl === "string" &&
    Array.isArray(value.sections)
  );
}

export function emptyDrafts(): Drafts {
  return {
    songs: {},
    collections: null,
    deletedSongIds: [],
    migrated: false,
  };
}

export function parseDrafts(value: unknown): Drafts | null {
  if (!isRecord(value)) {
    return null;
  }

  const songs: Record<string, BundledSong> = {};
  if (value.songs !== undefined) {
    if (!isRecord(value.songs)) {
      return null;
    }
    for (const [id, song] of Object.entries(value.songs)) {
      if (!isBundledSong(song) || song.id !== id) {
        return null;
      }
      songs[id] = song;
    }
  }

  let collections: Collection[] | null = null;
  if (value.collections !== undefined && value.collections !== null) {
    if (
      !Array.isArray(value.collections) ||
      !value.collections.every(isCollection)
    ) {
      return null;
    }
    collections = publicCollections(value.collections);
  }

  const deletedSongIds = isStringArray(value.deletedSongIds)
    ? [...new Set(value.deletedSongIds)]
    : [];

  return {
    songs,
    collections,
    deletedSongIds,
    migrated: value.migrated === true,
  };
}

export function catalogSongsById(
  catalog: Catalog,
): Record<string, BundledSong> {
  return Object.fromEntries(catalog.songs.map((song) => [song.id, song]));
}

export function pruneDrafts(drafts: Drafts, catalog: Catalog): Drafts {
  const published = catalogSongsById(catalog);
  const deletedSongIds = drafts.deletedSongIds.filter((id) => published[id]);
  const deleted = new Set(deletedSongIds);
  const songs: Record<string, BundledSong> = {};
  for (const [id, song] of Object.entries(drafts.songs)) {
    if (deleted.has(id)) {
      continue;
    }
    const chart = published[id];
    if (!chart || chartFingerprint(song) !== chartFingerprint(chart)) {
      songs[id] = song;
    }
  }
  const collections =
    drafts.collections &&
    !collectionsMatch(drafts.collections, catalog.collections)
      ? drafts.collections
      : null;
  return {
    songs,
    collections,
    deletedSongIds,
    migrated: drafts.migrated,
  };
}

export function draftsHavePendingWork(
  drafts: Drafts,
  catalog: Catalog,
): boolean {
  if (drafts.deletedSongIds.length > 0) {
    return true;
  }
  if (Object.keys(drafts.songs).length > 0) {
    return true;
  }
  if (
    drafts.collections &&
    !collectionsMatch(drafts.collections, catalog.collections)
  ) {
    return true;
  }
  return false;
}

export function clearedPublishedDrafts(
  drafts: Drafts,
  publishedIds: readonly string[],
  remainingDeletedIds: readonly string[],
): Drafts {
  const published = new Set(publishedIds);
  const songs = { ...drafts.songs };
  for (const id of published) {
    delete songs[id];
  }
  return {
    ...drafts,
    songs,
    collections: null,
    deletedSongIds: remainingDeletedIds.filter((id) => !published.has(id)),
  };
}
