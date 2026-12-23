import type { BundledSong } from "@/lib/import/types";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";

function publicCollectionIds(ids: string[]): string[] {
  return [...ids]
    .filter((id) => id !== FAVORITES_COLLECTION_ID)
    .sort((left, right) => left.localeCompare(right));
}

export function chartFingerprint(song: BundledSong): string {
  return JSON.stringify({
    id: song.id,
    title: song.title,
    artist: song.artist,
    collectionIds: publicCollectionIds(song.collectionIds),
    key: song.key,
    timeSignature: song.timeSignature,
    bpm: song.bpm,
    sourceLabel: song.sourceLabel,
    sourceUrl: song.sourceUrl,
    youtubeUrl: song.youtubeUrl ?? "",
    appleMusicUrl: song.appleMusicUrl ?? "",
    spotifyUrl: song.spotifyUrl ?? "",
    sections: song.sections.map((section) => ({
      label: section.label,
      lines: [...section.lines],
    })),
  });
}

export function chartsMatch(
  left: BundledSong,
  right: BundledSong | null | undefined,
): boolean {
  return Boolean(right) && chartFingerprint(left) === chartFingerprint(right!);
}

export function collectionsMatch(
  left: readonly { id: string; name: string }[],
  right: readonly { id: string; name: string }[],
): boolean {
  if (left.length !== right.length) {
    return false;
  }
  return left.every(
    (collection, index) =>
      collection.id === right[index]?.id &&
      collection.name === right[index]?.name,
  );
}
