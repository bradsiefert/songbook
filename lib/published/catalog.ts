import type { Collection, Song } from "@/lib/library/types";
import {
  readPublishedCollections,
  readPublishedSongs,
  updatePublishedSongTitle as writePublishedSongTitle,
  writePublishedCollections as savePublishedCollections,
  writePublishedSongs,
} from "@/lib/published/files";
import { clonePublishedSong } from "@/lib/published/song-publish";
import type {
  PublishedCatalog,
  PublishedSongView,
} from "@/lib/published/types";

export {
  hasPublishableChanges,
  songForPublish,
  withProjectListenLinks,
} from "@/lib/published/song-publish";

export async function readPublishedCatalog(): Promise<PublishedCatalog> {
  const [songs, collections] = await Promise.all([
    readPublishedSongs(),
    readPublishedCollections(),
  ]);
  return {
    collections,
    songs: songs.map((song) => clonePublishedSong(song)),
  };
}

export async function readPublishedSong(
  songId: string,
): Promise<PublishedSongView | null> {
  const catalog = await readPublishedCatalog();
  const song = catalog.songs.find((item) => item.id === songId);
  if (!song) {
    return null;
  }
  return {
    song: clonePublishedSong(song),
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

  if (collections.length > 0) {
    await savePublishedCollections(collections);
  }

  return writePublishedSongs(songsToPublish);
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

export async function writePublishedCollections(
  collections: Collection[],
): Promise<Collection[]> {
  return savePublishedCollections(collections);
}

export async function updatePublishedSongTitle(
  songId: string,
  title: string,
): Promise<boolean> {
  return writePublishedSongTitle(songId, title);
}

export async function listPublishedSongIds(): Promise<string[]> {
  const songs = await readPublishedSongs();
  return songs.map((song) => song.id);
}
