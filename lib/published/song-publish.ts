import { BUNDLED_SONGS } from "@/content/songs";
import { SEED_SONGS } from "@/lib/library/seed";
import { songDetailFields } from "@/lib/library/song-defaults";
import type { Song } from "@/lib/library/types";
import type { PublishedSongSummary } from "@/lib/published/types";

const PROJECT_LISTEN_LINKS = new Map(
  [...SEED_SONGS, ...BUNDLED_SONGS].map((song) => [
    song.id,
    {
      youtubeUrl: song.youtubeUrl ?? "",
      appleMusicUrl: song.appleMusicUrl ?? "",
      spotifyUrl: song.spotifyUrl ?? "",
    },
  ]),
);

export function withProjectListenLinks(song: Song): Song {
  const source = PROJECT_LISTEN_LINKS.get(song.id);
  if (!source) {
    return song;
  }

  return {
    ...song,
    youtubeUrl: song.youtubeUrl || source.youtubeUrl,
    appleMusicUrl: song.appleMusicUrl || source.appleMusicUrl,
    spotifyUrl: song.spotifyUrl || source.spotifyUrl,
  };
}

export function publishedSongSummary(song: Song): PublishedSongSummary {
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    collectionIds: [...song.collectionIds],
    key: song.key,
  };
}

function cloneSections(sections: Song["sections"]): Song["sections"] {
  return sections.map((section) => ({
    ...section,
    lines: [...section.lines],
  }));
}

export function clonePublishedSong(song: Song): Song {
  const detail = songDetailFields(song as unknown as Record<string, unknown>);
  return withProjectListenLinks({
    ...song,
    ...detail,
    collectionIds: [...song.collectionIds],
    sections: cloneSections(song.sections),
    originalSections: cloneSections(song.originalSections ?? song.sections),
  });
}

export function clonePublicSong(song: Song): Song {
  const cloned = clonePublishedSong(song);
  return {
    ...cloned,
    originalSections: [],
  };
}

export function songForPublish(song: Song): Song {
  const cloned = clonePublishedSong(song);
  return {
    ...cloned,
    key: song.originalKey,
    sections: song.originalSections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    transposeOffset: 0,
    cowboyChords: false,
    capo: 0,
  };
}

function publishFingerprint(song: Song): string {
  return JSON.stringify({
    id: song.id,
    title: song.title,
    artist: song.artist,
    collectionIds: [...song.collectionIds].sort(),
    key: song.key,
    originalKey: song.originalKey,
    timeSignature: song.timeSignature,
    bpm: song.bpm,
    sourceLabel: song.sourceLabel,
    sourceUrl: song.sourceUrl,
    youtubeUrl: song.youtubeUrl,
    appleMusicUrl: song.appleMusicUrl,
    spotifyUrl: song.spotifyUrl,
    sections: song.sections,
    originalSections: song.originalSections,
  });
}

export function hasPublishableChanges(
  local: Song,
  published: Song | null | undefined,
): boolean {
  if (!published) {
    return true;
  }
  return (
    publishFingerprint(songForPublish(local)) !==
    publishFingerprint(songForPublish(published))
  );
}
