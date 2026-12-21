import type { Collection, Song } from "@/lib/library/types";

export function songMatches(
  song: Song,
  query: string,
  collections: Collection[],
): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  const songbookNames = collections
    .filter((collection) => song.collectionIds.includes(collection.id))
    .map((collection) => collection.name.toLowerCase());
  return (
    song.title.toLowerCase().includes(normalized) ||
    song.artist.toLowerCase().includes(normalized) ||
    songbookNames.some((name) => name.includes(normalized))
  );
}
