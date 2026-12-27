import type { BundledSong } from "@/lib/import/types";
import { catalogSectionId, songFromDraft } from "@/lib/import/to-song";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
import { clampCapo } from "@/lib/library/song-defaults";
import type { ChartSection, Song } from "@/lib/library/types";
import type { SongViewPrefs } from "@/lib/editor/types";
import { transposeByStep } from "@/lib/library/ops";

function withStableSectionIds(
  songId: string,
  sections: ChartSection[],
  previous?: ChartSection[],
): ChartSection[] {
  const used = new Set<string>();
  return sections.map((section, index) => {
    // After a section is deleted, the remaining ids no longer match their
    // index, so both the kept id and the catalog id can already be taken.
    let id = previous?.[index]?.id;
    let next = index;
    while (id === undefined || used.has(id)) {
      id = catalogSectionId(songId, next);
      next += 1;
    }
    used.add(id);
    return { id, label: section.label, lines: [...section.lines] };
  });
}

export function songFromCatalog(
  song: BundledSong,
  previous?: Song | null,
): Song {
  const hydrated = songFromDraft(song, song.collectionIds, song.id);
  const sections = withStableSectionIds(
    song.id,
    hydrated.originalSections,
    previous?.originalSections,
  );
  return {
    ...hydrated,
    collectionIds: song.collectionIds.filter(
      (id) => id !== FAVORITES_COLLECTION_ID,
    ),
    sections: sections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    originalSections: sections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
  };
}

export function applySongView(song: Song, view?: SongViewPrefs | null): Song {
  const capo = clampCapo(view?.capo ?? 0);
  const cowboyChords = view?.cowboyChords === true;
  const offset = view?.transposeOffset ?? 0;
  const based: Song = {
    ...song,
    key: song.originalKey,
    sections: song.originalSections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    transposeOffset: 0,
    capo,
    cowboyChords,
  };
  if (offset === 0) {
    return based;
  }
  return transposeByStep(based, offset, "auto");
}

export function applyFavorite(song: Song, favorite: boolean): Song {
  const hasFavorite = song.collectionIds.includes(FAVORITES_COLLECTION_ID);
  if (favorite === hasFavorite) {
    return song;
  }
  return {
    ...song,
    collectionIds: favorite
      ? [...song.collectionIds, FAVORITES_COLLECTION_ID]
      : song.collectionIds.filter((id) => id !== FAVORITES_COLLECTION_ID),
  };
}
