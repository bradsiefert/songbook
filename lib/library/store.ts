import {
  composeLibrary,
  draftsFromLibrary,
  emptyPrefs,
  prefsFromLibrary,
  publishedSongsById,
} from "@/lib/editor/compose";
import { emptyDrafts, pruneDrafts } from "@/lib/editor/drafts-model";
import { migrateLegacyLibrary, readLegacyLibrary } from "@/lib/editor/migrate";
import { loadPrefs, savePrefs } from "@/lib/editor/prefs";
import type { Catalog, Drafts, EditorPrefs } from "@/lib/editor/types";
import type { LibraryState, Song } from "@/lib/library/types";

const SAVE_DELAY_MS = 300;

type EditorStore = {
  catalog: Catalog;
  drafts: Drafts;
  prefs: EditorPrefs;
  library: LibraryState;
  publishedById: Record<string, Song>;
};

const emptyCatalog: Catalog = { collections: [], songs: [] };

let store: EditorStore = {
  catalog: emptyCatalog,
  drafts: emptyDrafts(),
  prefs: emptyPrefs(),
  library: composeLibrary({
    catalog: emptyCatalog,
    drafts: emptyDrafts(),
    prefs: emptyPrefs(),
  }),
  publishedById: {},
};
let loaded = false;
let bootstrapped = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let draftWrite: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function snapshotFrom(
  catalog: Catalog,
  drafts: Drafts,
  prefs: EditorPrefs,
  previousSongs?: readonly Song[],
): EditorStore {
  return {
    catalog,
    drafts,
    prefs,
    library: composeLibrary({ catalog, drafts, prefs, previousSongs }),
    publishedById: publishedSongsById(catalog),
  };
}

async function persistDrafts(drafts: Drafts, keepalive = false): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }
  const body = JSON.stringify(drafts);
  draftWrite = draftWrite
    .catch(() => undefined)
    .then(async () => {
      await fetch("/api/editor/drafts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive,
      });
    });
  await draftWrite;
}

function scheduleSave(): void {
  if (typeof window === "undefined") {
    return;
  }
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    saveTimer = null;
    savePrefs(store.prefs);
    void persistDrafts(store.drafts);
  }, SAVE_DELAY_MS);
}

function flushSave(keepalive = false): Promise<void> {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  savePrefs(store.prefs);
  return persistDrafts(store.drafts, keepalive);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    flushSave(true);
  });
}

export function subscribeLibrary(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function bootstrapEditor(catalog: Catalog, drafts: Drafts): void {
  if (typeof window === "undefined" || !bootstrapped) {
    store = snapshotFrom(catalog, pruneDrafts(drafts, catalog), emptyPrefs());
    bootstrapped = true;
  }
}

export function flushEditor(): Promise<void> {
  return flushSave(false);
}

export function exportEditorBackup(): string {
  return JSON.stringify(
    {
      catalog: store.catalog,
      drafts: store.drafts,
      prefs: store.prefs,
    },
    null,
    2,
  );
}

export function getEditorSnapshot(): EditorStore {
  if (typeof window !== "undefined" && !loaded) {
    let drafts = store.drafts;
    let prefs = loadPrefs();
    if (!drafts.migrated) {
      const legacy = readLegacyLibrary();
      if (legacy) {
        const migrated = migrateLegacyLibrary(legacy, store.catalog);
        drafts = migrated.drafts;
        prefs = migrated.prefs;
        savePrefs(prefs);
        void persistDrafts(drafts);
      } else {
        drafts = { ...drafts, migrated: true };
        void persistDrafts(drafts);
      }
    }
    const pruned = pruneDrafts(drafts, store.catalog);
    if (JSON.stringify(pruned) !== JSON.stringify(drafts)) {
      void persistDrafts(pruned);
    }
    store = snapshotFrom(store.catalog, pruned, prefs);
    loaded = true;
  }
  return store;
}

export function getLibrarySnapshot(): LibraryState {
  return getEditorSnapshot().library;
}

export function getLibraryServerSnapshot(): LibraryState {
  return store.library;
}

export function getEditorServerSnapshot(): EditorStore {
  return store;
}

export function setLibraryState(
  next: LibraryState | ((current: LibraryState) => LibraryState),
): void {
  const current = getLibrarySnapshot();
  const nextLibrary = typeof next === "function" ? next(current) : next;
  const prefs = prefsFromLibrary(nextLibrary, store.prefs);
  const drafts = draftsFromLibrary(nextLibrary, store.catalog, store.drafts);
  store = {
    catalog: store.catalog,
    drafts,
    prefs,
    library: nextLibrary,
    publishedById: store.publishedById,
  };
  loaded = true;
  scheduleSave();
  emit();
}

export function applyPublishedCatalog(catalog: Catalog, drafts: Drafts): void {
  const prefs = store.prefs;
  store = snapshotFrom(
    catalog,
    pruneDrafts(drafts, catalog),
    prefs,
    store.library.songs,
  );
  loaded = true;
  savePrefs(store.prefs);
  emit();
}

export function restoreCatalogSong(songId: string): void {
  const published = store.catalog.songs.find((song) => song.id === songId);
  if (!published) {
    return;
  }
  const restored = composeLibrary({
    catalog: { collections: store.catalog.collections, songs: [published] },
    drafts: emptyDrafts(),
    prefs: store.prefs,
    previousSongs: store.library.songs,
  }).songs[0];
  if (!restored) {
    return;
  }
  const songs = store.library.songs.some((song) => song.id === songId)
    ? store.library.songs.map((song) => (song.id === songId ? restored : song))
    : [...store.library.songs, restored];
  setLibraryState({
    ...store.library,
    songs,
    selectedSongId: songId,
  });
}
