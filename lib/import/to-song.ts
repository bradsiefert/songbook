import { createId } from "@/lib/library/ids";
import { SONG_DETAIL_DEFAULTS } from "@/lib/library/song-defaults";
import type { ChartSection, Song } from "@/lib/library/types";
import type { BundledSong, ChartDraft } from "@/lib/import/types";

function cloneSections(sections: ChartSection[]): ChartSection[] {
  return sections.map((section) => ({
    ...section,
    lines: [...section.lines],
  }));
}

export function catalogSectionId(songId: string, index: number): string {
  return `${songId}-s-${index}`;
}

export function songFromDraft(
  draft: ChartDraft,
  collectionIds: string[] = [],
  id = createId("song"),
): Song {
  const sections = draft.sections.map((section, index) => ({
    id: catalogSectionId(id, index),
    label: section.label,
    lines: [...section.lines],
  }));

  return {
    id,
    title: draft.title,
    artist: draft.artist,
    collectionIds: [...collectionIds],
    key: draft.key,
    originalKey: draft.key,
    timeSignature: draft.timeSignature,
    bpm: draft.bpm,
    sourceLabel: draft.sourceLabel,
    sourceUrl: draft.sourceUrl,
    youtubeUrl: draft.youtubeUrl ?? SONG_DETAIL_DEFAULTS.youtubeUrl,
    appleMusicUrl: draft.appleMusicUrl ?? SONG_DETAIL_DEFAULTS.appleMusicUrl,
    spotifyUrl: draft.spotifyUrl ?? SONG_DETAIL_DEFAULTS.spotifyUrl,
    cowboyChords: SONG_DETAIL_DEFAULTS.cowboyChords,
    capo: SONG_DETAIL_DEFAULTS.capo,
    sections,
    originalSections: cloneSections(sections),
    transposeOffset: 0,
  };
}

export function songFromBundled(song: BundledSong): Song {
  return songFromDraft(song, song.collectionIds, song.id);
}

export function slugifySongTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "song";
}
