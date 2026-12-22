export type ChartSection = {
  id: string;
  label: string;
  lines: string[];
};

export type Song = {
  id: string;
  title: string;
  artist: string;
  collectionIds: string[];
  key: string;
  originalKey: string;
  timeSignature: string;
  bpm: string;
  sourceLabel: string;
  sourceUrl: string;
  youtubeUrl: string;
  appleMusicUrl: string;
  spotifyUrl: string;
  cowboyChords: boolean;
  capo: number;
  sections: ChartSection[];
  originalSections: ChartSection[];
  transposeOffset: number;
};

export type Collection = {
  id: string;
  name: string;
};

export type LibraryState = {
  collections: Collection[];
  songs: Song[];
  selectedSongId: string | null;
  bundledFingerprints?: Record<string, string>;
};

export type AccidentalPreference = "auto" | "sharp" | "flat";
