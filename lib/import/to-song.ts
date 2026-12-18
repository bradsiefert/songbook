import { createId } from "@/lib/library/ids";
import type { ChartSection, Song } from "@/lib/library/types";
import type { BundledSong, ChartDraft } from "@/lib/import/types";

function cloneSections(sections: ChartSection[]): ChartSection[] {
  return sections.map((section) => ({
    ...section,
    lines: [...section.lines],
  }));
}

export function songFromDraft(
  draft: ChartDraft,
  collectionIds: string[] = [],
  id = createId("song"),
): Song {
  const sections = draft.sections.map((section) => ({
    id: createId("section"),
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
