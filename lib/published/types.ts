import type { Collection, Song } from "@/lib/library/types";

export type PublishedSongSummary = {
  id: string;
  title: string;
  artist: string;
  collectionIds: string[];
  key: string;
};

export type PublishedSongList = {
  collections: Collection[];
  songs: PublishedSongSummary[];
};

export type PublishedCatalog = {
  collections: Collection[];
  songs: Song[];
};

export type PublishedSongNeighbor = {
  id: string;
  title: string;
};

export type PublishedSongView = {
  song: Song;
  neighbors: PublishedSongNeighbor[];
};
