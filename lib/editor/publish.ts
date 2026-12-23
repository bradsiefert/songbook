import { collectionsMatch } from "@/lib/editor/fingerprint";
import {
  catalogSongsById,
  clearedPublishedDrafts,
  pruneDrafts,
} from "@/lib/editor/drafts-model";
import { readDrafts, writeDrafts } from "@/lib/editor/drafts-file";
import type { Catalog, Drafts } from "@/lib/editor/types";
import { chartFingerprint } from "@/lib/editor/fingerprint";
import { readCatalog, writeCatalog } from "@/lib/published/files";
import { publishSongsToSite } from "@/lib/published/site";
import type { BundledSong } from "@/lib/import/types";

function songsToPublish(
  drafts: Drafts,
  catalog: Catalog,
  songId?: string,
): BundledSong[] {
  if (songId) {
    const draft = drafts.songs[songId];
    if (draft) {
      return [draft];
    }
    const published = catalogSongsById(catalog)[songId];
    return published ? [] : [];
  }
  return Object.values(drafts.songs);
}

export async function publishEditorDrafts(options?: {
  songId?: string;
}): Promise<{
  catalog: Catalog;
  drafts: Drafts;
  committed: boolean;
  pushed: boolean;
}> {
  const [catalog, storedDrafts] = await Promise.all([
    readCatalog(),
    readDrafts(),
  ]);
  const drafts = pruneDrafts(storedDrafts, catalog);
  const songId = options?.songId;
  const songs = songsToPublish(drafts, catalog, songId);
  const collections =
    drafts.collections &&
    !collectionsMatch(drafts.collections, catalog.collections)
      ? drafts.collections
      : undefined;
  const deletedSongIds = songId ? [] : drafts.deletedSongIds;

  if (songs.length === 0 && !collections && deletedSongIds.length === 0) {
    const site = await publishSongsToSite();
    return {
      catalog,
      drafts,
      committed: site.committed,
      pushed: site.pushed,
    };
  }

  const nextCatalog = await writeCatalog({
    songs,
    collections,
    deletedSongIds,
  });

  const publishedIds = [...songs.map((song) => song.id), ...deletedSongIds];
  const remainingDeleted = songId
    ? drafts.deletedSongIds
    : drafts.deletedSongIds.filter((id) => !deletedSongIds.includes(id));
  let nextDrafts = clearedPublishedDrafts(
    drafts,
    publishedIds,
    remainingDeleted,
  );

  if (songId && collections) {
    nextDrafts = { ...nextDrafts, collections: null };
  } else if (!songId) {
    nextDrafts = { ...nextDrafts, collections: null, deletedSongIds: [] };
  }

  const publishedById = catalogSongsById(nextCatalog);
  const leftover: Drafts["songs"] = {};
  for (const [id, draft] of Object.entries(nextDrafts.songs)) {
    const published = publishedById[id];
    if (!published || chartFingerprint(draft) !== chartFingerprint(published)) {
      leftover[id] = draft;
    }
  }
  nextDrafts = { ...nextDrafts, songs: leftover, migrated: true };

  await writeDrafts(nextDrafts);
  const site = await publishSongsToSite();
  return {
    catalog: nextCatalog,
    drafts: nextDrafts,
    committed: site.committed,
    pushed: site.pushed,
  };
}
