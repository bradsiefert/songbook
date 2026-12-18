import { songFromBundled } from "@/lib/import/to-song";
import type { BundledSong } from "@/lib/import/types";
import type { LibraryState } from "@/lib/library/types";

export function mergeBundledSongs(
  library: LibraryState,
  bundled: BundledSong[],
): LibraryState {
  const existing = new Set(library.songs.map((song) => song.id));
  const additions = bundled
    .filter((song) => !existing.has(song.id))
    .map((song) => songFromBundled(song));

  if (additions.length === 0) {
    return library;
  }

  return {
    ...library,
    songs: [...library.songs, ...additions],
  };
}
