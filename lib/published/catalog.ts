import {
  readCatalog,
  readPublishedCollections,
  readPublishedSongs,
} from "@/lib/published/files";
import { withProjectListenLinks } from "@/lib/published/listen-links";
import {
  clonePublicSong,
  publishedSongFromChart,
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
} from "@/lib/published/song-publish";

export async function readPublishedCatalog(): Promise<PublishedCatalog> {
  const catalog = await readCatalog();
  return {
    collections: catalog.collections,
    songs: catalog.songs.map((song) =>
      withProjectListenLinks(publishedSongFromChart(song)),
    ),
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
  const filled = withProjectListenLinks(song);
  const neighbors = orderedPublishedSongs({
    songs: songs.map((item) => publishedSongSummary(item)),
  }).map((item) => ({ id: item.id, title: item.title }));
  return {
    song: clonePublicSong(filled),
    neighbors,
  };
}

export async function listPublishedSongIds(): Promise<string[]> {
  const songs = await readPublishedSongs();
  return songs.map((song) => song.id);
}
