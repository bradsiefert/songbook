import { readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import collectionsFile from "@/content/collections.json";
import { BUNDLED_SONGS } from "@/content/songs";
import { songFromCatalog } from "@/lib/editor/hydrate";
import type { Catalog } from "@/lib/editor/types";
import type { BundledSong } from "@/lib/import/types";
import {
  FAMILY_SONGBOOK_ID,
  POTLUCK_SONGBOOK_ID,
  SEED_COLLECTIONS,
} from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import {
  bundledSongFromChart,
  publicCollections,
  songFileName,
} from "@/lib/published/chart-file";
import { songForPublish } from "@/lib/published/song-publish";
import { writeSongIndex } from "@/lib/songs/write-song-index";

export { bundledSongFromChart, publicCollections, songFileName };

const DEFAULT_COLLECTIONS: Collection[] = SEED_COLLECTIONS.filter(
  (collection) =>
    collection.id === FAMILY_SONGBOOK_ID ||
    collection.id === POTLUCK_SONGBOOK_ID,
);

function songsDir(root: string): string {
  return path.join(root, "content/songs");
}

function collectionsPath(root: string): string {
  return path.join(root, "content/collections.json");
}

function isCollection(value: unknown): value is Collection {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    typeof (value as Collection).id === "string" &&
    typeof (value as Collection).name === "string"
  );
}

function staticCollections(): Collection[] {
  if (!Array.isArray(collectionsFile) || !collectionsFile.every(isCollection)) {
    return DEFAULT_COLLECTIONS;
  }
  const collections = publicCollections(collectionsFile);
  return collections.length > 0 ? collections : DEFAULT_COLLECTIONS;
}

async function readCollectionsFile(root: string): Promise<Collection[] | null> {
  try {
    const raw = await readFile(collectionsPath(root), "utf8");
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

export async function readPublishedCollections(
  root = process.cwd(),
): Promise<Collection[]> {
  if (process.env.NODE_ENV === "production") {
    return staticCollections();
  }

  const stored = await readCollectionsFile(root);
  const collections = publicCollections(stored ?? DEFAULT_COLLECTIONS);
  return collections.length > 0 ? collections : DEFAULT_COLLECTIONS;
}

export async function writePublishedCollections(
  collections: Collection[],
  root = process.cwd(),
): Promise<Collection[]> {
  const next = publicCollections(collections);
  const saved = next.length > 0 ? next : await readPublishedCollections(root);
  await writeFile(collectionsPath(root), `${JSON.stringify(saved, null, 2)}\n`);
  return saved;
}

async function readSongFilesFromDisk(root: string): Promise<BundledSong[]> {
  const dir = songsDir(root);
  const entries = (await readdir(dir))
    .filter((name) => name.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  const songs: BundledSong[] = [];
  for (const name of entries) {
    const raw = await readFile(path.join(dir, name), "utf8");
    songs.push(JSON.parse(raw) as BundledSong);
  }
  return songs;
}

export async function readBundledSongs(
  root = process.cwd(),
): Promise<BundledSong[]> {
  if (process.env.NODE_ENV === "production") {
    return BUNDLED_SONGS;
  }

  try {
    return await readSongFilesFromDisk(root);
  } catch {
    return BUNDLED_SONGS;
  }
}

export async function readCatalog(root = process.cwd()): Promise<Catalog> {
  const [songs, collections] = await Promise.all([
    readBundledSongs(root),
    readPublishedCollections(root),
  ]);
  return { songs, collections };
}

export async function readPublishedSongs(
  root = process.cwd(),
): Promise<Song[]> {
  const bundled = await readBundledSongs(root);
  return bundled.map((song) => songFromCatalog(song));
}

async function writeSongFile(
  song: BundledSong,
  root: string,
): Promise<BundledSong> {
  const filePath = path.join(songsDir(root), songFileName(song.id));
  await writeFile(filePath, `${JSON.stringify(song, null, 2)}\n`);
  return song;
}

async function deleteSongFile(songId: string, root: string): Promise<void> {
  try {
    await unlink(path.join(songsDir(root), songFileName(songId)));
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return;
    }
    throw error;
  }
}

function stripMissingCollections(
  song: BundledSong,
  collectionIds: ReadonlySet<string>,
): BundledSong {
  const nextIds = song.collectionIds.filter((id) => collectionIds.has(id));
  if (nextIds.length === song.collectionIds.length) {
    return song;
  }
  return { ...song, collectionIds: nextIds };
}

export async function writeCatalog(
  input: {
    songs?: BundledSong[];
    collections?: Collection[];
    deletedSongIds?: string[];
  },
  root = process.cwd(),
): Promise<Catalog> {
  const deleted = new Set(input.deletedSongIds ?? []);
  for (const songId of deleted) {
    await deleteSongFile(songId, root);
  }

  for (const song of input.songs ?? []) {
    if (!deleted.has(song.id)) {
      await writeSongFile(song, root);
    }
  }

  if (input.collections) {
    const saved = await writePublishedCollections(input.collections, root);
    const allowed = new Set(saved.map((collection) => collection.id));
    const remaining = await readSongFilesFromDisk(root);
    for (const song of remaining) {
      const next = stripMissingCollections(song, allowed);
      if (next !== song) {
        await writeSongFile(next, root);
      }
    }
  }

  await writeSongIndex(root);
  return readCatalog(root);
}

export async function writePublishedSong(
  song: Song,
  root = process.cwd(),
): Promise<Song> {
  const bundled = bundledSongFromChart(songForPublish(song));
  await writeSongFile(bundled, root);
  await writeSongIndex(root);
  return songFromCatalog(bundled);
}

export async function writePublishedSongs(
  songs: Song[],
  root = process.cwd(),
): Promise<Song[]> {
  const published: Song[] = [];
  for (const song of songs) {
    published.push(await writePublishedSong(song, root));
  }
  return published;
}
