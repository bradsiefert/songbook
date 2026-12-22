import { songFromBundled } from "@/lib/import/to-song";
import type { BundledSong } from "@/lib/import/types";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
import type { LibraryState, Song } from "@/lib/library/types";

const LISTEN_LINK_KEYS = ["youtubeUrl", "appleMusicUrl", "spotifyUrl"] as const;

export type ListenLinkSource = Pick<BundledSong, "id"> &
  Partial<Pick<BundledSong, (typeof LISTEN_LINK_KEYS)[number]>>;

type ChartFingerprintSource = {
  id: string;
  title: string;
  artist: string;
  collectionIds: string[];
  key: string;
  timeSignature: string;
  bpm: string;
  sourceLabel: string;
  sourceUrl: string;
  youtubeUrl?: string;
  appleMusicUrl?: string;
  spotifyUrl?: string;
  sections: { label: string; lines: string[] }[];
};

function chartFingerprint(
  source: ChartFingerprintSource,
  includeListenLinks: boolean,
): string {
  return JSON.stringify({
    id: source.id,
    title: source.title,
    artist: source.artist,
    collectionIds: [...source.collectionIds].sort(),
    key: source.key,
    timeSignature: source.timeSignature,
    bpm: source.bpm,
    sourceLabel: source.sourceLabel,
    sourceUrl: source.sourceUrl,
    ...(includeListenLinks
      ? {
          youtubeUrl: source.youtubeUrl ?? "",
          appleMusicUrl: source.appleMusicUrl ?? "",
          spotifyUrl: source.spotifyUrl ?? "",
        }
      : {}),
    sections: source.sections.map((section) => ({
      label: section.label,
      lines: section.lines,
    })),
  });
}

export function bundledChartFingerprint(song: BundledSong): string {
  return chartFingerprint(
    {
      id: song.id,
      title: song.title,
      artist: song.artist,
      collectionIds: song.collectionIds.filter(
        (id) => id !== FAVORITES_COLLECTION_ID,
      ),
      key: song.key,
      timeSignature: song.timeSignature,
      bpm: song.bpm,
      sourceLabel: song.sourceLabel,
      sourceUrl: song.sourceUrl,
      youtubeUrl: song.youtubeUrl ?? "",
      appleMusicUrl: song.appleMusicUrl ?? "",
      spotifyUrl: song.spotifyUrl ?? "",
      sections: song.sections,
    },
    true,
  );
}

function bundledChartBodyFingerprint(song: BundledSong): string {
  return chartFingerprint(
    {
      id: song.id,
      title: song.title,
      artist: song.artist,
      collectionIds: song.collectionIds.filter(
        (id) => id !== FAVORITES_COLLECTION_ID,
      ),
      key: song.key,
      timeSignature: song.timeSignature,
      bpm: song.bpm,
      sourceLabel: song.sourceLabel,
      sourceUrl: song.sourceUrl,
      sections: song.sections,
    },
    false,
  );
}

function songChartBodyFingerprint(song: Song): string {
  return chartFingerprint(
    {
      id: song.id,
      title: song.title,
      artist: song.artist,
      collectionIds: song.collectionIds.filter(
        (id) => id !== FAVORITES_COLLECTION_ID,
      ),
      key: song.originalKey,
      timeSignature: song.timeSignature,
      bpm: song.bpm,
      sourceLabel: song.sourceLabel,
      sourceUrl: song.sourceUrl,
      sections: song.originalSections ?? song.sections,
    },
    false,
  );
}

function fingerprintsEqual(
  left: Record<string, string>,
  right: Record<string, string>,
): boolean {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) {
    return false;
  }
  return leftKeys.every((key) => left[key] === right[key]);
}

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

function applyBundledSong(existing: Song, source: BundledSong): Song {
  const fresh = songFromBundled(source);
  const keepFavorite =
    existing.collectionIds.includes(FAVORITES_COLLECTION_ID) &&
    !fresh.collectionIds.includes(FAVORITES_COLLECTION_ID);
  return {
    ...fresh,
    id: existing.id,
    collectionIds: keepFavorite
      ? [...fresh.collectionIds, FAVORITES_COLLECTION_ID]
      : fresh.collectionIds,
  };
}

export function mergeBundledSongs(
  library: LibraryState,
  bundled: BundledSong[],
  linkSources: ListenLinkSource[] = [],
): LibraryState {
  const bundledById = new Map(bundled.map((song) => [song.id, song]));
  const existing = new Set(library.songs.map((song) => song.id));
  const additions = bundled
    .filter((song) => !existing.has(song.id))
    .map((song) => songFromBundled(song));

  const sources = new Map<string, ListenLinkSource>();
  for (const source of [...linkSources, ...bundled]) {
    sources.set(source.id, source);
  }

  const previousFingerprints = library.bundledFingerprints ?? {};
  const nextFingerprints: Record<string, string> = { ...previousFingerprints };

  let songsChanged = additions.length > 0;
  const songs = library.songs.map((song) => {
    const bundledSong = bundledById.get(song.id);
    if (bundledSong) {
      const nextFingerprint = bundledChartFingerprint(bundledSong);
      const appliedFingerprint = previousFingerprints[song.id];
      nextFingerprints[song.id] = nextFingerprint;

      if (appliedFingerprint === nextFingerprint) {
        const filled = backfillListenLinks(song, sources.get(song.id));
        if (filled !== song) {
          songsChanged = true;
        }
        return filled;
      }

      if (
        !appliedFingerprint &&
        songChartBodyFingerprint(song) ===
          bundledChartBodyFingerprint(bundledSong)
      ) {
        const filled = backfillListenLinks(song, sources.get(song.id));
        if (filled !== song) {
          songsChanged = true;
        }
        return filled;
      }

      songsChanged = true;
      return applyBundledSong(song, bundledSong);
    }

    const filled = backfillListenLinks(song, sources.get(song.id));
    if (filled !== song) {
      songsChanged = true;
    }
    return filled;
  });

  for (const song of bundled) {
    if (!existing.has(song.id)) {
      nextFingerprints[song.id] = bundledChartFingerprint(song);
    }
  }

  const fingerprintsChanged = !fingerprintsEqual(
    previousFingerprints,
    nextFingerprints,
  );

  if (!songsChanged && !fingerprintsChanged) {
    return library;
  }

  return {
    ...library,
    songs: songsChanged ? [...songs, ...additions] : library.songs,
    bundledFingerprints: nextFingerprints,
  };
}

export function findBundledSong(
  songId: string | null | undefined,
  bundled: BundledSong[],
): BundledSong | undefined {
  if (!songId) {
    return undefined;
  }
  return bundled.find((song) => song.id === songId);
}

/**
 * Replaces the stored copy of a bundled song with a fresh copy built from its
 * project file. Songbook membership comes from the file; a favorite set in this
 * browser is kept. Returns the same library when the song is not bundled or is
 * not in the library.
 */
export function reloadBundledSong(
  library: LibraryState,
  songId: string,
  bundled: BundledSong[],
): LibraryState {
  const source = findBundledSong(songId, bundled);
  if (!source) {
    return library;
  }
  const index = library.songs.findIndex((song) => song.id === songId);
  if (index === -1) {
    return library;
  }

  const songs = [...library.songs];
  songs[index] = applyBundledSong(library.songs[index], source);
  return {
    ...library,
    songs,
    bundledFingerprints: {
      ...(library.bundledFingerprints ?? {}),
      [songId]: bundledChartFingerprint(source),
    },
  };
}
