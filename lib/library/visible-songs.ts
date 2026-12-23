import { unpublishedSongs } from "@/lib/editor/pending";
import { songMatches } from "@/lib/library/search";
import { stepSongId } from "@/lib/library/step-song";
import {
  FAVORITES_COLLECTION_ID,
  UNPUBLISHED_COLLECTION_ID,
} from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import type { Catalog } from "@/lib/editor/types";
import { hasUnpublishedSong } from "@/lib/editor/pending";

export function librarySongsMatchingQuery(
  songs: Song[],
  query: string,
  collections: Collection[],
  catalog: Catalog,
): Song[] {
  const normalized = query.trim().toLowerCase();
  const searching = normalized.length > 0;
  const queryNamesUnpublished = searching && "unpublished".includes(normalized);

  return songs.filter(
    (song) =>
      songMatches(song, normalized, collections) ||
      (queryNamesUnpublished && hasUnpublishedSong(song, catalog)),
  );
}

export function songsInEditorView(
  matchingSongs: Song[],
  collectionId: string | null,
  catalog: Catalog,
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
    return unpublishedSongs(matchingSongs, catalog);
  }
  return matchingSongs.filter((song) =>
    song.collectionIds.includes(collectionId),
  );
}

export { stepSongId };
