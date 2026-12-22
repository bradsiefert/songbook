import { songMatches } from "@/lib/library/search";
import { stepSongId } from "@/lib/library/step-song";
import { unpublishedSongs } from "@/lib/published/unpublished-songs";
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

export { stepSongId };
