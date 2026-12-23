import { chartFingerprint } from "@/lib/editor/fingerprint";
import { songFromCatalog } from "@/lib/editor/hydrate";
import type { BundledSong } from "@/lib/import/types";
import { songDetailFields } from "@/lib/library/song-defaults";
import type { Song } from "@/lib/library/types";
import { bundledSongFromChart } from "@/lib/published/chart-file";
import type { PublishedSongSummary } from "@/lib/published/types";

function isEditorSong(song: Song | BundledSong): song is Song {
  return "originalKey" in song && Array.isArray(song.originalSections);
}

export function publishedSongSummary(
  song: Song | BundledSong,
): PublishedSongSummary {
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    collectionIds: [...song.collectionIds],
    key: song.key,
  };
}

function cloneSections(sections: Song["sections"]): Song["sections"] {
  return sections.map((section) => ({
    ...section,
    lines: [...section.lines],
  }));
}

export function clonePublishedSong(song: Song): Song {
  const detail = songDetailFields(song as unknown as Record<string, unknown>);
  return {
    ...song,
    ...detail,
    collectionIds: [...song.collectionIds],
    sections: cloneSections(song.sections),
    originalSections: cloneSections(song.originalSections ?? song.sections),
  };
}

export function clonePublicSong(song: Song): Song {
  const cloned = clonePublishedSong(song);
  return {
    ...cloned,
    originalSections: [],
  };
}

export function songForPublish(song: Song): Song {
  const cloned = clonePublishedSong(song);
  return {
    ...cloned,
    key: song.originalKey,
    sections: song.originalSections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    transposeOffset: 0,
    cowboyChords: false,
    capo: 0,
  };
}

function chartFromComparable(song: Song | BundledSong): BundledSong {
  return isEditorSong(song) ? bundledSongFromChart(song) : song;
}

export function hasPublishableChanges(
  local: Song,
  published: Song | BundledSong | null | undefined,
): boolean {
  if (!published) {
    return true;
  }
  return (
    chartFingerprint(chartFromComparable(local)) !==
    chartFingerprint(chartFromComparable(published))
  );
}

export function publishedSongFromChart(song: BundledSong): Song {
  return songFromCatalog(song);
}
