import { FAMILY_CHARTS } from "@/lib/library/family-charts";
import { SONG_DETAIL_DEFAULTS } from "@/lib/library/song-defaults";
import type {
  ChartSection,
  Collection,
  LibraryState,
  Song,
} from "@/lib/library/types";

function section(id: string, label: string, lines: string[]): ChartSection {
  return { id, label, lines };
}

function sectionId(songId: string, label: string, index: number): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${songId}-${slug || "section"}-${index + 1}`;
}

function song(
  partial: Omit<
    Song,
    | "originalKey"
    | "originalSections"
    | "transposeOffset"
    | "youtubeUrl"
    | "appleMusicUrl"
    | "spotifyUrl"
    | "cowboyChords"
    | "capo"
  > &
    Partial<Pick<Song, "youtubeUrl" | "appleMusicUrl" | "spotifyUrl">>,
): Song {
  return {
    ...SONG_DETAIL_DEFAULTS,
    ...partial,
    originalKey: partial.key,
    originalSections: partial.sections.map((item) => ({
      ...item,
      lines: [...item.lines],
    })),
    transposeOffset: 0,
  };
}

export const FAMILY_SONGBOOK_ID = "family-singalong";
export const POTLUCK_SONGBOOK_ID = "potluck";
export const FAVORITES_COLLECTION_ID = "favorites";
export const UNPUBLISHED_COLLECTION_ID = "unpublished";

export const SEED_COLLECTIONS: Collection[] = [
  { id: FAVORITES_COLLECTION_ID, name: "Favorites" },
  { id: FAMILY_SONGBOOK_ID, name: "Family Songbook" },
  { id: POTLUCK_SONGBOOK_ID, name: "Potluck Songbook" },
];

export const SEED_SONGS: Song[] = [
  song({
    id: "current-template",
    title: "Song Title",
    artist: "Songwriter and/or Artist",
    collectionIds: [FAMILY_SONGBOOK_ID],
    key: "C",
    timeSignature: "#/#",
    bpm: "##",
    sourceLabel: "#",
    sourceUrl: "https://example.com/current-template",
    sections: [
      section("verse", "[Verse]", [
        "C                 G/B       Am7",
        "This is a test of native Pages",
        "Fmaj7        G7          C",
        "Chord alignment over lyrics",
      ]),
    ],
  }),
  ...FAMILY_CHARTS.map((chart) =>
    song({
      id: chart.id,
      title: chart.title,
      artist: chart.artist,
      collectionIds: [FAMILY_SONGBOOK_ID],
      key: chart.key,
      timeSignature: chart.timeSignature,
      bpm: chart.bpm,
      sourceLabel: chart.sourceLabel,
      sourceUrl: "",
      youtubeUrl: chart.youtubeUrl ?? SONG_DETAIL_DEFAULTS.youtubeUrl,
      appleMusicUrl: chart.appleMusicUrl ?? SONG_DETAIL_DEFAULTS.appleMusicUrl,
      spotifyUrl: chart.spotifyUrl ?? SONG_DETAIL_DEFAULTS.spotifyUrl,
      sections: chart.sections.map((item, index) =>
        section(sectionId(chart.id, item.label, index), item.label, [
          ...item.lines,
        ]),
      ),
    }),
  ),
];

export function createSeedLibrary(): LibraryState {
  return {
    collections: SEED_COLLECTIONS.map((collection) => ({ ...collection })),
    songs: SEED_SONGS.map((item) => ({
      ...item,
      collectionIds: [...item.collectionIds],
      sections: item.sections.map((sectionItem) => ({
        ...sectionItem,
        lines: [...sectionItem.lines],
      })),
      originalSections: item.originalSections.map((sectionItem) => ({
        ...sectionItem,
        lines: [...sectionItem.lines],
      })),
    })),
    selectedSongId: "nine-to-five",
  };
}
