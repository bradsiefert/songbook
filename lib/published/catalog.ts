import { applyTranspose } from "@/lib/library/ops";
import {
  FAMILY_SONGBOOK_ID,
  POTLUCK_SONGBOOK_ID,
  SEED_COLLECTIONS,
  SEED_SONGS,
} from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import { getPublishedStore } from "@/lib/published/kv";
import type {
  PublishedCatalog,
  PublishedKey,
  PublishedSongView,
} from "@/lib/published/types";

const CATALOG_KEY = "catalog";

function songKeyName(songId: string): string {
  return `key-${songId}`;
}

function cloneSong(song: Song): Song {
  return {
    ...song,
    collectionIds: [...song.collectionIds],
    sections: song.sections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    originalSections: song.originalSections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
  };
}

export function songForPublish(song: Song): Song {
  return {
    ...cloneSong(song),
    key: song.originalKey,
    sections: song.originalSections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    transposeOffset: 0,
  };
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
    return existing;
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
    return cloneSong(song);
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
  };
}

export async function publishSong(
  song: Song,
  collections: Collection[],
): Promise<Song> {
  const catalog = await readPublishedCatalog();
  const published = songForPublish(song);
  const nextCollections = publicCollections(collections);
  const songs = catalog.songs.some((item) => item.id === published.id)
    ? catalog.songs.map((item) => (item.id === published.id ? published : item))
    : [...catalog.songs, published];

  await writeJson(CATALOG_KEY, {
    collections:
      nextCollections.length > 0 ? nextCollections : catalog.collections,
    songs,
  });
  await writeJson(songKeyName(published.id), {
    key: song.key,
    transposeOffset: song.transposeOffset,
  } satisfies PublishedKey);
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

export async function listPublishedSongIds(): Promise<string[]> {
  const catalog = await readPublishedCatalog();
  return catalog.songs.map((song) => song.id);
}
