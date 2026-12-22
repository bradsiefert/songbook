import { BUNDLED_SONGS } from "@/content/songs";
import { mergeBundledSongs } from "@/lib/library/bundled";
import { createSeedLibrary, SEED_SONGS } from "@/lib/library/seed";
import { loadLibrary, saveLibrary } from "@/lib/library/storage";
import type { LibraryState } from "@/lib/library/types";

function withBundledSongs(library: LibraryState): LibraryState {
  return mergeBundledSongs(library, BUNDLED_SONGS, SEED_SONGS);
}

const serverSnapshot: LibraryState = withBundledSongs(createSeedLibrary());
let current: LibraryState = serverSnapshot;
let loaded = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeLibrary(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLibrarySnapshot(): LibraryState {
  if (typeof window !== "undefined") {
    if (!loaded) {
      const loadedLibrary = loadLibrary();
      current = withBundledSongs(loadedLibrary);
      if (current !== loadedLibrary) {
        saveLibrary(current);
      }
      loaded = true;
    } else {
      const merged = withBundledSongs(current);
      if (merged !== current) {
        current = merged;
        saveLibrary(current);
      }
    }
  }
  return current;
}

export function getLibraryServerSnapshot(): LibraryState {
  return serverSnapshot;
}

export function setLibraryState(
  next: LibraryState | ((current: LibraryState) => LibraryState),
): void {
  current = typeof next === "function" ? next(getLibrarySnapshot()) : next;
  loaded = true;
  if (typeof window !== "undefined") {
    saveLibrary(current);
  }
  emit();
}
