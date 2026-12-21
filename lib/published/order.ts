import type { Song } from "@/lib/library/types";
import type { PublishedCatalog } from "@/lib/published/types";

export type PublishedLetterGroup = {
  letter: string;
  songs: Song[];
};

export function songsInCollection(songs: Song[], collectionId: string): Song[] {
  return songs.filter((song) => song.collectionIds.includes(collectionId));
}

export function comparePublishedSongs(left: Song, right: Song): number {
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

export function orderedPublishedSongs(catalog: PublishedCatalog): Song[] {
  return [...catalog.songs].sort(comparePublishedSongs);
}

export function songIndexLetter(title: string): string {
  const first = title
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .charAt(0)
    .toUpperCase();
  if (/^[A-Z]$/.test(first)) {
    return first;
  }
  if (/^[0-9]$/.test(first)) {
    return "0–9";
  }
  return "#";
}

export function letterAnchorId(letter: string): string {
  switch (letter) {
    case "0–9":
      return "letter-num";
    case "#":
      return "letter-other";
    default:
      return `letter-${letter.toLowerCase()}`;
  }
}

export function groupPublishedSongsByLetter(
  songs: Song[],
): PublishedLetterGroup[] {
  const groups: PublishedLetterGroup[] = [];
  for (const song of songs) {
    const letter = songIndexLetter(song.title);
    const current = groups[groups.length - 1];
    if (!current || current.letter !== letter) {
      groups.push({ letter, songs: [song] });
      continue;
    }
    current.songs.push(song);
  }
  return groups;
}

export function neighborSongs(
  songs: Song[],
  songId: string,
): { previous: Song | null; next: Song | null } {
  const index = songs.findIndex((song) => song.id === songId);
  if (index < 0) {
    return { previous: null, next: null };
  }
  return {
    previous: songs[index - 1] ?? null,
    next: songs[index + 1] ?? null,
  };
}
