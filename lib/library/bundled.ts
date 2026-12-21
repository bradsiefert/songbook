import { songFromBundled } from "@/lib/import/to-song";
import type { BundledSong } from "@/lib/import/types";
import type { LibraryState, Song } from "@/lib/library/types";

const LISTEN_LINK_KEYS = ["youtubeUrl", "appleMusicUrl", "spotifyUrl"] as const;

export type ListenLinkSource = Pick<BundledSong, "id"> &
  Partial<Pick<BundledSong, (typeof LISTEN_LINK_KEYS)[number]>>;

function backfillListenLinks(
  song: Song,
  source: ListenLinkSource | undefined,
): Song {
  if (!source) {
    return song;
  }

  let next = song;
  for (const key of LISTEN_LINK_KEYS) {
    const projectLink = source[key];
    if (!next[key] && projectLink) {
      next = { ...next, [key]: projectLink };
    }
  }
  return next;
}

export function mergeBundledSongs(
  library: LibraryState,
  bundled: BundledSong[],
  linkSources: ListenLinkSource[] = [],
): LibraryState {
  const existing = new Set(library.songs.map((song) => song.id));
  const additions = bundled
    .filter((song) => !existing.has(song.id))
    .map((song) => songFromBundled(song));

  const sources = new Map<string, ListenLinkSource>();
  for (const source of [...linkSources, ...bundled]) {
    sources.set(source.id, source);
  }

  let backfilled = false;
  const songs = library.songs.map((song) => {
    const next = backfillListenLinks(song, sources.get(song.id));
    if (next !== song) {
      backfilled = true;
    }
    return next;
  });

  if (additions.length === 0 && !backfilled) {
    return library;
  }

  return {
    ...library,
    songs: [...songs, ...additions],
  };
}
