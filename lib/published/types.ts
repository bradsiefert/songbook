import type { Collection, Song } from "@/lib/library/types";

export type PublishedKey = {
  key: string;
  transposeOffset: number;
};

export type PublishedCatalog = {
  collections: Collection[];
  songs: Song[];
};

export type PublishedSongView = {
  song: Song;
  collections: Collection[];
  songs: Song[];
};
