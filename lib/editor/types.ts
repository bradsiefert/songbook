import type { BundledSong } from "@/lib/import/types";
import type { Collection } from "@/lib/library/types";

export type Catalog = {
  collections: Collection[];
  songs: BundledSong[];
};

export type Drafts = {
  songs: Record<string, BundledSong>;
  collections: Collection[] | null;
  deletedSongIds: string[];
  migrated: boolean;
};

export type SongViewPrefs = {
  transposeOffset: number;
  capo: number;
  cowboyChords: boolean;
};

export type EditorPrefs = {
  favoriteIds: string[];
  favoritesName: string;
  selectedSongId: string | null;
  views: Record<string, SongViewPrefs>;
};
