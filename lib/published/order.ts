export type OrderedPublishedSong = {
  id: string;
  title: string;
  artist: string;
  collectionIds: string[];
};

export function songsInCollection<T extends { collectionIds: string[] }>(
  songs: T[],
  collectionId: string,
): T[] {
  return songs.filter((song) => song.collectionIds.includes(collectionId));
}

export function comparePublishedSongs(
  left: OrderedPublishedSong,
  right: OrderedPublishedSong,
): number {
  const titleOrder = left.title.localeCompare(right.title, undefined, {
    numeric: true,
    sensitivity: "base",
  });
  if (titleOrder !== 0) {
    return titleOrder;
  }
  const artistOrder = left.artist.localeCompare(right.artist, undefined, {
    sensitivity: "base",
  });
  if (artistOrder !== 0) {
    return artistOrder;
  }
  return left.id.localeCompare(right.id);
}

export function orderedPublishedSongs<T extends OrderedPublishedSong>(catalog: {
  songs: T[];
}): T[] {
  return [...catalog.songs].sort(comparePublishedSongs);
}
