import { applyTranspose } from "@/lib/library/ops";
import {
  FAMILY_SONGBOOK_ID,
  POTLUCK_SONGBOOK_ID,
  SEED_COLLECTIONS,
  SEED_SONGS,
} from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import { getPublishedStore } from "@/lib/published/kv";
import {
  clonePublishedSong,
  songForPublish,
  withProjectListenLinks,
} from "@/lib/published/song-publish";
import type {
  PublishedCatalog,
  PublishedKey,
  PublishedSongView,
} from "@/lib/published/types";

export {
  hasPublishableChanges,
  songForPublish,
  withProjectListenLinks,
} from "@/lib/published/song-publish";

const CATALOG_KEY = "catalog";

function songKeyName(songId: string): string {
  return `key-${songId}`;
}

function publicCollections(collections: Collection[]): Collection[] {
  return collections.filter(
    (collection) =>
      collection.id === FAMILY_SONGBOOK_ID ||
      collection.id === POTLUCK_SONGBOOK_ID ||
      collection.id.startsWith("folder-"),
  );
}

function seedCatalog(): PublishedCatalog {
  return {
    collections: publicCollections(SEED_COLLECTIONS),
    songs: SEED_SONGS.filter((song) => song.id !== "current-template").map(
      (song) => songForPublish(song),
    ),
  };
}

async function readJson<T>(key: string): Promise<T | null> {
  const raw = await getPublishedStore().get(key);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as T;
}

async function writeJson(key: string, value: unknown): Promise<void> {
  await getPublishedStore().set(key, JSON.stringify(value));
}

export async function readPublishedCatalog(): Promise<PublishedCatalog> {
  const existing = await readJson<PublishedCatalog>(CATALOG_KEY);
  if (
    existing &&
    Array.isArray(existing.songs) &&
    Array.isArray(existing.collections)
  ) {
    return {
      collections: existing.collections,
      songs: existing.songs.map((song) => clonePublishedSong(song)),
    };
  }

  const seeded = seedCatalog();
  await writeJson(CATALOG_KEY, seeded);
  return seeded;
}

export async function readPublishedKey(
  songId: string,
): Promise<PublishedKey | null> {
  return readJson<PublishedKey>(songKeyName(songId));
}

export function applyPublishedKey(
  song: Song,
  publishedKey: PublishedKey | null,
): Song {
  if (!publishedKey) {
    return clonePublishedSong(song);
  }
  return applyTranspose(song, publishedKey.transposeOffset, "auto");
}

export async function readPublishedSong(
  songId: string,
): Promise<PublishedSongView | null> {
  const catalog = await readPublishedCatalog();
  const song = catalog.songs.find((item) => item.id === songId);
  if (!song) {
    return null;
  }
  const publishedKey = await readPublishedKey(songId);
  return {
    song: applyPublishedKey(song, publishedKey),
    collections: catalog.collections,
    songs: catalog.songs,
  };
}

export async function publishSongs(
  songsToPublish: Song[],
  collections: Collection[],
): Promise<Song[]> {
  if (songsToPublish.length === 0) {
    return [];
  }

  const catalog = await readPublishedCatalog();
  const published = songsToPublish.map((song) => songForPublish(song));
  const publishedById = new Map(published.map((song) => [song.id, song]));
  const existingIds = new Set(catalog.songs.map((song) => song.id));
  const songs = [
    ...catalog.songs.map((song) => publishedById.get(song.id) ?? song),
    ...published.filter((song) => !existingIds.has(song.id)),
  ];
  const nextCollections = publicCollections(collections);

  await writeJson(CATALOG_KEY, {
    collections:
      nextCollections.length > 0 ? nextCollections : catalog.collections,
    songs,
  });

  for (const song of songsToPublish) {
    await writeJson(songKeyName(song.id), {
      key: song.key,
      transposeOffset: song.transposeOffset,
    } satisfies PublishedKey);
  }

  return published;
}

export async function publishSong(
  song: Song,
  collections: Collection[],
): Promise<Song> {
  const [published] = await publishSongs([song], collections);
  if (!published) {
    throw new Error("Could not publish that song.");
  }
  return published;
}

export async function writePublishedKey(
  songId: string,
  publishedKey: PublishedKey,
): Promise<boolean> {
  const catalog = await readPublishedCatalog();
  if (!catalog.songs.some((song) => song.id === songId)) {
    return false;
  }
  await writeJson(songKeyName(songId), publishedKey);
  return true;
}

export async function writePublishedCollections(
  collections: Collection[],
): Promise<Collection[]> {
  const catalog = await readPublishedCatalog();
  const nextCollections = publicCollections(collections);
  const saved =
    nextCollections.length > 0 ? nextCollections : catalog.collections;
  await writeJson(CATALOG_KEY, {
    collections: saved,
    songs: catalog.songs,
  });
  return saved;
}

export async function updatePublishedSongTitle(
  songId: string,
  title: string,
): Promise<boolean> {
  const nextTitle = title.trim();
  if (!nextTitle) {
    return false;
  }
  const catalog = await readPublishedCatalog();
  if (!catalog.songs.some((song) => song.id === songId)) {
    return false;
  }
  await writeJson(CATALOG_KEY, {
    collections: catalog.collections,
    songs: catalog.songs.map((song) =>
      song.id === songId ? { ...song, title: nextTitle } : song,
    ),
  });
  return true;
}

export async function listPublishedSongIds(): Promise<string[]> {
  const catalog = await readPublishedCatalog();
  return catalog.songs.map((song) => song.id);
}
