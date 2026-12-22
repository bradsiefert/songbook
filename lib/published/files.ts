import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { BUNDLED_SONGS } from "@/content/songs";
import { songFromBundled } from "@/lib/import/to-song";
import type { BundledSong } from "@/lib/import/types";
import {
  FAMILY_SONGBOOK_ID,
  FAVORITES_COLLECTION_ID,
  POTLUCK_SONGBOOK_ID,
  SEED_COLLECTIONS,
} from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import { writeSongIndex } from "@/lib/songs/write-song-index";
import { songForPublish } from "@/lib/published/song-publish";

const SONGS_DIR = path.join(process.cwd(), "content/songs");
const COLLECTIONS_PATH = path.join(process.cwd(), "content/collections.json");
const SONG_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const DEFAULT_COLLECTIONS: Collection[] = SEED_COLLECTIONS.filter(
  (collection) =>
    collection.id === FAMILY_SONGBOOK_ID ||
    collection.id === POTLUCK_SONGBOOK_ID,
);

export function bundledSongFromChart(song: Song): BundledSong {
  const published = songForPublish(song);
  return {
    id: published.id,
    title: published.title,
    artist: published.artist,
    collectionIds: published.collectionIds.filter(
      (id) => id !== FAVORITES_COLLECTION_ID,
    ),
    key: published.key,
    timeSignature: published.timeSignature,
    bpm: published.bpm,
    sourceLabel: published.sourceLabel,
    sourceUrl: published.sourceUrl,
    youtubeUrl: published.youtubeUrl,
    appleMusicUrl: published.appleMusicUrl,
    spotifyUrl: published.spotifyUrl,
    sections: published.sections.map((section) => ({
      label: section.label,
      lines: [...section.lines],
    })),
  };
}

export function songFileName(songId: string): string {
  if (!SONG_ID_PATTERN.test(songId)) {
    throw new Error("That song id cannot be saved as a project file.");
  }
  return `${songId}.json`;
}

function isCollection(value: unknown): value is Collection {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    typeof (value as Collection).id === "string" &&
    typeof (value as Collection).name === "string"
  );
}

export function publicCollections(collections: Collection[]): Collection[] {
  return collections.filter(
    (collection) =>
      collection.id === FAMILY_SONGBOOK_ID ||
      collection.id === POTLUCK_SONGBOOK_ID ||
      collection.id.startsWith("folder-"),
  );
}

async function readCollectionsFile(): Promise<Collection[] | null> {
  try {
    const raw = await readFile(COLLECTIONS_PATH, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isCollection)) {
      return null;
    }
    return parsed;
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return null;
    }
    throw error;
  }
}

export async function readPublishedCollections(): Promise<Collection[]> {
  const stored = await readCollectionsFile();
  const collections = publicCollections(stored ?? DEFAULT_COLLECTIONS);
  return collections.length > 0 ? collections : DEFAULT_COLLECTIONS;
}

export async function writePublishedCollections(
  collections: Collection[],
): Promise<Collection[]> {
  const next = publicCollections(collections);
  const saved = next.length > 0 ? next : await readPublishedCollections();
  await writeFile(COLLECTIONS_PATH, `${JSON.stringify(saved, null, 2)}\n`);
  return saved;
}

async function readSongFilesFromDisk(): Promise<BundledSong[]> {
  const entries = (await readdir(SONGS_DIR))
    .filter((name) => name.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  const songs: BundledSong[] = [];
  for (const name of entries) {
    const raw = await readFile(path.join(SONGS_DIR, name), "utf8");
    songs.push(JSON.parse(raw) as BundledSong);
  }
  return songs;
}

export async function readBundledSongs(): Promise<BundledSong[]> {
  if (process.env.NODE_ENV === "production") {
    return BUNDLED_SONGS;
  }

  try {
    return await readSongFilesFromDisk();
  } catch {
    return BUNDLED_SONGS;
  }
}

export async function readPublishedSongs(): Promise<Song[]> {
  const bundled = await readBundledSongs();
  return bundled.map((song) => songFromBundled(song));
}

export async function writePublishedSong(song: Song): Promise<Song> {
  const bundled = bundledSongFromChart(song);
  const filePath = path.join(SONGS_DIR, songFileName(bundled.id));
  await writeFile(filePath, `${JSON.stringify(bundled, null, 2)}\n`);
  await writeSongIndex();
  return songFromBundled(bundled);
}

export async function writePublishedSongs(songs: Song[]): Promise<Song[]> {
  const published: Song[] = [];
  for (const song of songs) {
    published.push(await writePublishedSong(song));
  }
  return published;
}

export async function updatePublishedSongTitle(
  songId: string,
  title: string,
): Promise<boolean> {
  const nextTitle = title.trim();
  if (!nextTitle) {
    return false;
  }

  const filePath = path.join(SONGS_DIR, songFileName(songId));
  let raw: string;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return false;
    }
    throw error;
  }

  const song = JSON.parse(raw) as BundledSong;
  song.title = nextTitle;
  await writeFile(filePath, `${JSON.stringify(song, null, 2)}\n`);
  return true;
}
