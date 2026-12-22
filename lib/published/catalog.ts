import type { Collection, Song } from "@/lib/library/types";
import {
  readPublishedCollections,
  readPublishedSongs,
  updatePublishedSongTitle as writePublishedSongTitle,
  writePublishedCollections as savePublishedCollections,
  writePublishedSongs,
} from "@/lib/published/files";
import {
  clonePublicSong,
  clonePublishedSong,
  publishedSongSummary,
} from "@/lib/published/song-publish";
import { orderedPublishedSongs } from "@/lib/published/order";
import type {
  PublishedCatalog,
  PublishedSongList,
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

export async function readPublishedSongList(): Promise<PublishedSongList> {
  const [songs, collections] = await Promise.all([
    readPublishedSongs(),
    readPublishedCollections(),
  ]);
  return {
    collections,
    songs: orderedPublishedSongs({
      songs: songs.map((song) => publishedSongSummary(song)),
    }),
  };
}

export async function readPublishedSongView(
  songId: string,
): Promise<PublishedSongView | null> {
  const songs = await readPublishedSongs();
  const song = songs.find((item) => item.id === songId);
  if (!song) {
    return null;
  }
  const neighbors = orderedPublishedSongs({
    songs: songs.map((item) => publishedSongSummary(item)),
  }).map((item) => ({ id: item.id, title: item.title }));
  return {
    song: clonePublicSong(song),
    neighbors,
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
