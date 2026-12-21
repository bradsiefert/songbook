export type ChartDraftSection = {
  label: string;
  lines: string[];
};

export type ChartDraft = {
  title: string;
  artist: string;
  key: string;
  timeSignature: string;
  bpm: string;
  sourceLabel: string;
  sourceUrl: string;
  youtubeUrl?: string;
  appleMusicUrl?: string;
  spotifyUrl?: string;
  sections: ChartDraftSection[];
};

export type ChartParseResult = {
  draft: ChartDraft;
  warnings: string[];
};

export type BundledSong = ChartDraft & {
  id: string;
  collectionIds: string[];
};

export type ChartParseOptions = {
  title?: string;
  artist?: string;
  sourceLabel?: string;
  sourceUrl?: string;
};
