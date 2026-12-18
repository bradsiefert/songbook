import type { Song } from "@/lib/library/types";

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function findMatchingSong(
  songs: Song[],
  title: string,
  artist: string,
): Song | null {
  const nextTitle = normalize(title);
  const nextArtist = normalize(artist);
  return (
    songs.find(
      (song) =>
        normalize(song.title) === nextTitle &&
        normalize(song.artist) === nextArtist,
    ) ?? null
  );
}
