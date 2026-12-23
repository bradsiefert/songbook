import type { BundledSong } from "@/lib/import/types";
import {
  FAMILY_SONGBOOK_ID,
  FAVORITES_COLLECTION_ID,
  POTLUCK_SONGBOOK_ID,
} from "@/lib/library/seed";
import type { Collection, Song } from "@/lib/library/types";
import { songForPublish } from "@/lib/published/song-publish";

const SONG_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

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

export function publicCollections(collections: Collection[]): Collection[] {
  return collections.filter(
    (collection) =>
      collection.id === FAMILY_SONGBOOK_ID ||
      collection.id === POTLUCK_SONGBOOK_ID ||
      collection.id.startsWith("folder-"),
  );
}
