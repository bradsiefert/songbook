import type { Song } from "@/lib/library/types";

export function hydratePublicSong(song: Song): Song {
  if (song.originalSections.length > 0) {
    return song;
  }
  return {
    ...song,
    originalSections: song.sections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
  };
}
