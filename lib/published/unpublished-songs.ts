import type { Song } from "@/lib/library/types";
import { hasPublishableChanges } from "@/lib/published/song-publish";

export function unpublishedSongs(
  songs: Song[],
  publishedById: Readonly<Record<string, Song>>,
): Song[] {
  return songs.filter((song) =>
    hasPublishableChanges(song, publishedById[song.id]),
  );
}
