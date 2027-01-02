import {
  FAVORITES_COLLECTION_ID,
  POTLUCK_SONGBOOK_ID,
} from "@/lib/library/seed";
import { songDetailFields } from "@/lib/library/song-defaults";
import type { Collection, LibraryState, Song } from "@/lib/library/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)];
}

function collectionIdsFromSong(song: Record<string, unknown>): string[] | null {
  if (isStringArray(song.collectionIds)) {
    return uniqueIds(song.collectionIds);
  }
  if (typeof song.collectionId === "string") {
    return [song.collectionId];
  }
  if (song.collectionId === undefined && song.collectionIds === undefined) {
    return [];
  }
  return null;
}

function migrateSong(value: unknown): Song | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    !Array.isArray(value.sections)
  ) {
    return null;
  }

  const collectionIds = collectionIdsFromSong(value);
  if (!collectionIds) {
    return null;
  }

  const rest = { ...value };
  delete rest.collectionId;
  return {
    ...(rest as Omit<Song, "collectionIds">),
    collectionIds,
    ...songDetailFields(value),
  };
}

function migrateCollections(value: unknown): Collection[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const collections: Collection[] = [];
  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.name !== "string"
    ) {
      return null;
    }
    collections.push({
      id: item.id,
      name: item.name,
    });
  }

  const hasFavorites = collections.some(
    (collection) => collection.id === FAVORITES_COLLECTION_ID,
  );
  if (!hasFavorites) {
    const hasPotluck = collections.some(
      (collection) =>
        collection.id === POTLUCK_SONGBOOK_ID ||
        collection.name === "Potluck Songbook",
    );
    if (!hasPotluck) {
      collections.push({ id: POTLUCK_SONGBOOK_ID, name: "Potluck Songbook" });
    }
    collections.unshift({
      id: FAVORITES_COLLECTION_ID,
      name: "Favorites",
    });
  }

  return collections;
}

export function migrateLibrary(value: unknown): LibraryState | null {
  if (!isRecord(value) || !Array.isArray(value.songs)) {
    return null;
  }

  const collections = migrateCollections(value.collections);
  if (!collections) {
    return null;
  }

  const songs: Song[] = [];
  for (const item of value.songs) {
    const song = migrateSong(item);
    if (!song) {
      return null;
    }
    songs.push(song);
  }

  return {
    collections,
    songs,
    selectedSongId:
      typeof value.selectedSongId === "string" || value.selectedSongId === null
        ? value.selectedSongId
        : (songs[0]?.id ?? null),
  };
}
