import { BUNDLED_SONGS } from "@/content/songs";
import { applyTranspose } from "@/lib/library/ops";
import {
  FAMILY_SONGBOOK_ID,
  POTLUCK_SONGBOOK_ID,
  SEED_COLLECTIONS,
  SEED_SONGS,
} from "@/lib/library/seed";
import { songDetailFields } from "@/lib/library/song-defaults";
import type { Collection, Song } from "@/lib/library/types";
import { getPublishedStore } from "@/lib/published/kv";
import type {
  PublishedCatalog,
  PublishedKey,
  PublishedSongView,
} from "@/lib/published/types";

const PROJECT_LISTEN_LINKS = new Map(
  [...SEED_SONGS, ...BUNDLED_SONGS].map((song) => [
    song.id,
    {
      youtubeUrl: song.youtubeUrl ?? "",
      appleMusicUrl: song.appleMusicUrl ?? "",
      spotifyUrl: song.spotifyUrl ?? "",
    },
  ]),
);

export function withProjectListenLinks(song: Song): Song {
  const source = PROJECT_LISTEN_LINKS.get(song.id);
  if (!source) {
    return song;
  }

  return {
    ...song,
    youtubeUrl: song.youtubeUrl || source.youtubeUrl,
    appleMusicUrl: song.appleMusicUrl || source.appleMusicUrl,
    spotifyUrl: song.spotifyUrl || source.spotifyUrl,
  };
}

const CATALOG_KEY = "catalog";

function songKeyName(songId: string): string {
  return `key-${songId}`;
}

function cloneSong(song: Song): Song {
  const detail = songDetailFields(song as unknown as Record<string, unknown>);
  return withProjectListenLinks({
    ...song,
    ...detail,
    collectionIds: [...song.collectionIds],
    sections: song.sections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    originalSections: (song.originalSections ?? song.sections).map(
      (section) => ({
        ...section,
        lines: [...section.lines],
      }),
    ),
  });
}

export function songForPublish(song: Song): Song {
  const cloned = cloneSong(song);
  return {
    ...cloned,
    key: song.originalKey,
    sections: song.originalSections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    transposeOffset: 0,
    cowboyChords: false,
    capo: 0,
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
    return {
      collections: existing.collections,
      songs: existing.songs.map((song) => cloneSong(song)),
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

export async function listPublishedSongIds(): Promise<string[]> {
  const catalog = await readPublishedCatalog();
  return catalog.songs.map((song) => song.id);
}
