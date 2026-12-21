import { unpublishedSongs } from "@/lib/library/ops";
import { songMatches } from "@/lib/library/search";
import {
  FAVORITES_COLLECTION_ID,
  UNPUBLISHED_COLLECTION_ID,
} from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import { hasPublishableChanges } from "@/lib/published/song-publish";

export function librarySongsMatchingQuery(
  songs: Song[],
  query: string,
  collections: Collection[],
  publishedById: Readonly<Record<string, Song>>,
  publishedReady: boolean,
): Song[] {
  const normalized = query.trim().toLowerCase();
  const searching = normalized.length > 0;
  const queryNamesUnpublished =
    searching && "unpublished".includes(normalized);

  return songs.filter(
    (song) =>
      songMatches(song, normalized, collections) ||
      (publishedReady &&
        queryNamesUnpublished &&
        hasPublishableChanges(song, publishedById[song.id])),
  );
}

export function songsInEditorView(
  matchingSongs: Song[],
  collectionId: string | null,
  publishedById: Readonly<Record<string, Song>>,
  publishedReady: boolean,
): Song[] {
  if (!collectionId) {
    return matchingSongs;
  }
  if (collectionId === FAVORITES_COLLECTION_ID) {
    return matchingSongs.filter((song) =>
      song.collectionIds.includes(FAVORITES_COLLECTION_ID),
    );
  }
  if (collectionId === UNPUBLISHED_COLLECTION_ID) {
    return publishedReady
      ? unpublishedSongs(matchingSongs, publishedById)
      : [];
  }
  return matchingSongs.filter((song) =>
    song.collectionIds.includes(collectionId),
  );
}

export function stepSongId(
  songs: Song[],
  selectedSongId: string | null,
  step: -1 | 1,
): string | null {
  if (songs.length === 0) {
    return null;
  }
  if (!selectedSongId) {
    return step === 1 ? songs[0].id : songs[songs.length - 1].id;
  }

  const index = songs.findIndex((song) => song.id === selectedSongId);
  if (index < 0) {
    return step === 1 ? songs[0].id : songs[songs.length - 1].id;
  }

  return songs[index + step]?.id ?? selectedSongId;
}
