import { BUNDLED_SONGS } from "@/content/songs";
import { mergeBundledSongs } from "@/lib/library/bundled";
import { createSeedLibrary, SEED_SONGS } from "@/lib/library/seed";
import { loadLibrary, saveLibrary } from "@/lib/library/storage";
import type { LibraryState } from "@/lib/library/types";

const SAVE_DELAY_MS = 300;

function withBundledSongs(library: LibraryState): LibraryState {
  return mergeBundledSongs(library, BUNDLED_SONGS, SEED_SONGS);
}

const serverSnapshot: LibraryState = withBundledSongs(createSeedLibrary());
let current: LibraryState = serverSnapshot;
let loaded = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function flushSave(): void {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (typeof window !== "undefined") {
    saveLibrary(current);
  }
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
    saveLibrary(current);
  }, SAVE_DELAY_MS);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushSave);
}

export function subscribeLibrary(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLibrarySnapshot(): LibraryState {
  if (typeof window !== "undefined" && !loaded) {
    const loadedLibrary = loadLibrary();
    current = withBundledSongs(loadedLibrary);
    if (current !== loadedLibrary) {
      saveLibrary(current);
    }
    loaded = true;
  }
  return current;
}

export function getLibraryServerSnapshot(): LibraryState {
  return serverSnapshot;
}

export function setLibraryState(
  next: LibraryState | ((current: LibraryState) => LibraryState),
): void {
  const nextState =
    typeof next === "function" ? next(getLibrarySnapshot()) : next;
  current = withBundledSongs(nextState);
  loaded = true;
  scheduleSave();
  emit();
}
