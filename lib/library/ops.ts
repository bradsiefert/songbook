import { simplifyCowboyLines } from "@/lib/chords/cowboy";
import {
  parseKey,
  spellingForPreference,
  transposeKeyName,
  type AccidentalPreference,
} from "@/lib/chords/keys";
import {
  keySemitoneDelta,
  transposeChordLine,
  transposeLines,
} from "@/lib/chords/transpose";
import { createId } from "@/lib/library/ids";
import {
  FAVORITES_COLLECTION_ID,
  UNPUBLISHED_COLLECTION_ID,
} from "@/lib/library/seed";
import { clampCapo, SONG_DETAIL_DEFAULTS } from "@/lib/library/song-defaults";
import type {
  ChartSection,
  Collection,
  LibraryState,
  Song,
} from "@/lib/library/types";

function cloneSections(sections: ChartSection[]): ChartSection[] {
  return sections.map((section) => ({
    ...section,
    lines: [...section.lines],
  }));
}

export function cloneSong(song: Song): Song {
  return {
    ...song,
    collectionIds: [...song.collectionIds],
    sections: cloneSections(song.sections),
    originalSections: cloneSections(song.originalSections),
  };
}

export function displayedSections(song: Song): ChartSection[] {
  if (song.transposeOffset === 0) {
    return cloneSections(song.originalSections);
  }
  const spelling = spellingForPreference("auto", song.key);
  return song.originalSections.map((section) => ({
    ...section,
    lines: transposeLines(section.lines, song.transposeOffset, spelling),
  }));
}

export function capoShapeKey(
  song: Song,
  preference: AccidentalPreference = "auto",
): string {
  const capo = clampCapo(song.capo);
  if (capo === 0) {
    return song.key;
  }
  return transposeKeyName(song.key, -capo, preference);
}

export function capoMetaText(
  song: Song,
  preference: AccidentalPreference = "auto",
): string | null {
  const capo = clampCapo(song.capo);
  if (capo === 0) {
    return null;
  }
  return `Capo ${capo} · Sounds in ${song.key} · Play ${capoShapeKey(song, preference)}`;
}

function capoShapeSpelling(
  song: Song,
  preference: AccidentalPreference,
): "sharp" | "flat" {
  return spellingForPreference(preference, capoShapeKey(song, preference));
}

export function soundingLineFromCapo(
  line: string,
  song: Song,
  preference: AccidentalPreference = "auto",
): string {
  const capo = clampCapo(song.capo);
  if (capo === 0) {
    return line;
  }
  return transposeChordLine(
    line,
    capo,
    spellingForPreference(preference, song.key),
  );
}

export function viewSections(
  song: Song,
  options?: {
    editing?: boolean;
    preference?: AccidentalPreference;
    cowboyChords?: boolean;
  },
): ChartSection[] {
  let next = cloneSections(song.sections);
  if (!options?.editing) {
    const cowboyChords = options?.cowboyChords ?? song.cowboyChords;
    if (cowboyChords) {
      next = next.map((section) => ({
        ...section,
        lines: simplifyCowboyLines(section.lines),
      }));
    }
  }

  const capo = clampCapo(song.capo);
  if (capo === 0) {
    return next;
  }

  const preference = options?.preference ?? "auto";
  const spelling = capoShapeSpelling(song, preference);
  return next.map((section) => ({
    ...section,
    lines: transposeLines(section.lines, -capo, spelling),
  }));
}

export function songForView(
  song: Song,
  options?: {
    editing?: boolean;
    preference?: AccidentalPreference;
    cowboyChords?: boolean;
  },
): Song {
  return {
    ...cloneSong(song),
    capo: clampCapo(song.capo),
    sections: viewSections(song, options),
  };
}

export function applyTranspose(
  song: Song,
  semitonesFromOriginal: number,
  preference: AccidentalPreference,
): Song {
  const nextKey = transposeKeyName(
    song.originalKey,
    semitonesFromOriginal,
    preference,
  );
  const spelling = spellingForPreference(preference, nextKey);
  return {
    ...song,
    key: nextKey,
    transposeOffset: semitonesFromOriginal,
    sections: song.originalSections.map((section) => ({
      ...section,
      lines: transposeLines(section.lines, semitonesFromOriginal, spelling),
    })),
  };
}

export function resetTranspose(
  song: Song,
  preference: AccidentalPreference = "auto",
): Song {
  return applyTranspose(song, 0, preference);
}

export function transposeByStep(
  song: Song,
  step: number,
  preference: AccidentalPreference,
): Song {
  return applyTranspose(song, song.transposeOffset + step, preference);
}

export function transposeToKey(
  song: Song,
  targetKey: string,
  preference: AccidentalPreference,
): Song {
  const delta = keySemitoneDelta(song.originalKey, targetKey);
  if (delta === null) {
    return song;
  }
  // The key name comes from the original key, so a minor song stays minor
  // when the target is picked from a list of major names. In auto mode, honor
  // an explicit sharp/flat spelling on the chosen target key (e.g. F# vs Gb).
  const parsedTarget = parseKey(targetKey);
  const effectivePreference: AccidentalPreference =
    preference === "auto" && parsedTarget?.accidental
      ? parsedTarget.accidental === "#"
        ? "sharp"
        : "flat"
      : preference;
  return applyTranspose(song, delta, effectivePreference);
}

export function respellSong(
  song: Song,
  preference: AccidentalPreference,
): Song {
  return applyTranspose(song, song.transposeOffset, preference);
}

export function commitOriginalKey(song: Song): Song {
  return {
    ...song,
    originalKey: song.key,
    originalSections: cloneSections(song.sections),
    sections: cloneSections(song.sections),
    transposeOffset: 0,
  };
}

export function commitSongEdits(
  song: Song,
  next: Song,
  preference: AccidentalPreference = "auto",
): Song {
  // A retyped key makes the chart as shown the new original.
  const keyChanged = next.key !== song.key;
  const inverse = keyChanged ? 0 : -song.transposeOffset;
  const spelling = spellingForPreference(preference, song.originalKey);
  const originalSections = next.sections.map((section) => ({
    ...section,
    lines:
      inverse === 0
        ? [...section.lines]
        : transposeLines(section.lines, inverse, spelling),
  }));

  return {
    ...next,
    originalKey: keyChanged ? next.key : song.originalKey,
    originalSections,
    transposeOffset: keyChanged ? 0 : song.transposeOffset,
    sections: cloneSections(next.sections),
  };
}

export function createEmptySong(collectionIds: string[] = []): Song {
  const sections = [
    {
      id: createId("section"),
      label: "[Verse]",
      lines: ["C", "New lyric line"],
    },
  ];
  return {
    id: createId("song"),
    title: "Untitled Song",
    artist: "Songwriter and/or Artist",
    collectionIds,
    key: "C",
    originalKey: "C",
    timeSignature: "4/4",
    bpm: "",
    sourceLabel: "",
    sourceUrl: "",
    ...SONG_DETAIL_DEFAULTS,
    sections,
    originalSections: cloneSections(sections),
    transposeOffset: 0,
  };
}

export function collectionIdsForNewSong(collectionId: string | null): string[] {
  if (!collectionId || collectionId === UNPUBLISHED_COLLECTION_ID) {
    return [];
  }
  return [collectionId];
}

export function createCollection(name: string): Collection {
  return {
    id: createId("folder"),
    name,
  };
}

export function songbookCollections(
  collections: Collection[],
): Collection[] {
  return collections.filter(
    (collection) => collection.id !== FAVORITES_COLLECTION_ID,
  );
}

export function reorderSongbooks(
  library: LibraryState,
  orderedSongbookIds: string[],
): LibraryState {
  const favorites = library.collections.filter(
    (collection) => collection.id === FAVORITES_COLLECTION_ID,
  );
  const songbooks = songbookCollections(library.collections);
  if (orderedSongbookIds.length !== songbooks.length) {
    return library;
  }
  const byId = new Map(
    songbooks.map((collection) => [collection.id, collection]),
  );
  if (!orderedSongbookIds.every((id) => byId.has(id))) {
    return library;
  }
  const reordered = orderedSongbookIds.map((id) => byId.get(id)!);
  return {
    ...library,
    collections: [...favorites, ...reordered],
  };
}

export function renameCollection(
  library: LibraryState,
  collectionId: string,
  name: string,
): LibraryState {
  const nextName = name.trim();
  if (!nextName) {
    return library;
  }
  return {
    ...library,
    collections: library.collections.map((collection) =>
      collection.id === collectionId
        ? { ...collection, name: nextName }
        : collection,
    ),
  };
}

export function removeCollection(
  library: LibraryState,
  collectionId: string,
): LibraryState {
  if (
    collectionId === FAVORITES_COLLECTION_ID ||
    collectionId === UNPUBLISHED_COLLECTION_ID
  ) {
    return library;
  }
  return {
    ...library,
    collections: library.collections.filter(
      (collection) => collection.id !== collectionId,
    ),
    songs: library.songs.map((song) =>
      song.collectionIds.includes(collectionId)
        ? {
            ...song,
            collectionIds: song.collectionIds.filter(
              (id) => id !== collectionId,
            ),
          }
        : song,
    ),
  };
}

export function replaceSong(library: LibraryState, song: Song): LibraryState {
  return {
    ...library,
    songs: library.songs.map((item) => (item.id === song.id ? song : item)),
  };
}

export function toggleFavorite(song: Song): Song {
  const included = song.collectionIds.includes(FAVORITES_COLLECTION_ID);
  return {
    ...song,
    collectionIds: included
      ? song.collectionIds.filter((id) => id !== FAVORITES_COLLECTION_ID)
      : [...song.collectionIds, FAVORITES_COLLECTION_ID],
  };
}

export function removeSong(
  library: LibraryState,
  songId: string,
): LibraryState {
  const songs = library.songs.filter((song) => song.id !== songId);
  return {
    ...library,
    songs,
    selectedSongId:
      library.selectedSongId === songId
        ? (songs[0]?.id ?? null)
        : library.selectedSongId,
  };
}
