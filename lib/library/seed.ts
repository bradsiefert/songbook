import type { ChartSection, Collection, LibraryState, Song } from "@/lib/library/types"

function section(id: string, label: string, lines: string[]): ChartSection {
  return { id, label, lines }
}

function song(partial: Omit<Song, "originalKey" | "originalSections" | "transposeOffset">): Song {
  return {
    ...partial,
    originalKey: partial.key,
    originalSections: partial.sections.map((item) => ({
      ...item,
      lines: [...item.lines],
    })),
    transposeOffset: 0,
  }
}

export const FAMILY_SONGBOOK_ID = "family-singalong"
export const POTLUCK_SONGBOOK_ID = "potluck"

export const SEED_COLLECTIONS: Collection[] = [
  { id: FAMILY_SONGBOOK_ID, name: "Family Songbook" },
  { id: POTLUCK_SONGBOOK_ID, name: "Potluck Songbook" },
]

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
  song({
    id: "country-roads-sample",
    title: "Take Me Home, Country Roads",
    artist: "Sample chart",
    collectionIds: [FAMILY_SONGBOOK_ID],
    key: "G",
    timeSignature: "4/4",
    bpm: "82",
    sourceLabel: "Sample Chart",
    sourceUrl: "https://example.com/country-roads-sample",
    sections: [
      section("intro", "[Intro]", [
        "G          D/F#      Em         C",
        "G          D         C          G",
      ]),
      section("verse-1", "[Verse 1]", [
        "G                D/F#",
        "Porch light on at the county line",
        "Em               C",
        "Radio low and the night is kind",
        "G                D",
        "Headlights drawing a silver seam",
        "C                G",
        "Carrying us through a quiet dream",
      ]),
      section("chorus", "[Chorus]", [
        "G                D",
        "Take the long way past the pines",
        "Em               C",
        "Every mile still feels like mine",
        "G                D/F#",
        "Sing it out till the valley rings",
        "C                G",
        "Home is wherever the chorus sings",
      ]),
    ],
  }),
  song({
    id: "biscuits-sample",
    title: "Biscuits",
    artist: "Sample chart",
    collectionIds: [FAMILY_SONGBOOK_ID, POTLUCK_SONGBOOK_ID],
    key: "C",
    timeSignature: "4/4",
    bpm: "96",
    sourceLabel: "Sample Chart",
    sourceUrl: "https://example.com/biscuits-sample",
    sections: [
      section("verse", "[Verse]", [
        "C                G/B         Am7",
        "Flour on the counter, morning light",
        "Fmaj7            G7          C",
        "Kettle singing, everything right",
        "C                G/B         Am7",
        "Pass the jam and save a seat",
        "F/G              G7          C",
        "Warm little kitchen, something sweet",
      ]),
      section("chorus", "[Chorus]", [
        "F                C/E         Dm7",
        "Biscuits in the oven, butter near",
        "G7               C",
        "Everybody's welcome here",
      ]),
    ],
  }),
  song({
    id: "another-day-sample",
    title: "Another Day of Sun",
    artist: "Sample chart",
    collectionIds: [POTLUCK_SONGBOOK_ID],
    key: "A",
    timeSignature: "4/4",
    bpm: "120",
    sourceLabel: "Sample Chart",
    sourceUrl: "https://example.com/another-day-sample",
    sections: [
      section("intro", "[Intro]", [
        "A           E/G#        F#m         D",
        "A           E           D           A",
      ]),
      section("verse", "[Verse]", [
        "A                 E/G#",
        "Traffic humming in a major key",
        "F#m               D",
        "Everybody chasing who they'll be",
        "A                 E",
        "Windows down and the chorus starts",
        "D                 A",
        "City lights on a hundred hearts",
      ]),
      section("chorus", "[Chorus]", [
        "D                 A/C#",
        "Another day of sun on the avenue",
        "Bm                E",
        "Hold the note till the sky turns blue",
        "D                 A/C#",
        "Step in time with the open street",
        "Bm                E          A",
        "Hope is loud when the downbeat meets",
      ]),
      section("bridge", "[Bridge]", [
        "F#m              D",
        "If the take runs long, we start again",
        "A                E",
        "Count it off and smile at the end",
      ]),
    ],
  }),
  song({
    id: "long-sample",
    title: "Porchlight Round",
    artist: "Sample chart",
    collectionIds: [FAMILY_SONGBOOK_ID],
    key: "D",
    timeSignature: "3/4",
    bpm: "88",
    sourceLabel: "Sample Chart",
    sourceUrl: "https://example.com/porchlight-round",
    sections: Array.from({ length: 8 }, (_, index) =>
      section(`round-${index + 1}`, `[Verse ${index + 1}]`, [
        "D                A/C#        Bm7",
        "Lantern swinging by the garden gate",
        "G                A7          D",
        "Neighbors humming while the evening waits",
        "D                A/C#        Bm7",
        "One more chorus, then the harmony",
        "G/B              A7          D",
        "Folds the night in easy company",
      ]),
    ),
  }),
]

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
    selectedSongId: "current-template",
  }
}
