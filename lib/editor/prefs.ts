import { emptyPrefs } from "@/lib/editor/compose";
import type { EditorPrefs, SongViewPrefs } from "@/lib/editor/types";
import { clampCapo } from "@/lib/library/song-defaults";

export const EDITOR_PREFS_KEY = "brad-os-songbook-prefs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function parseView(value: unknown): SongViewPrefs | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    transposeOffset:
      typeof value.transposeOffset === "number" &&
      Number.isFinite(value.transposeOffset)
        ? Math.round(value.transposeOffset)
        : 0,
    capo: clampCapo(value.capo),
    cowboyChords: value.cowboyChords === true,
  };
}

export function parsePrefs(value: unknown): EditorPrefs {
  const fallback = emptyPrefs();
  if (!isRecord(value)) {
    return fallback;
  }

  const views: Record<string, SongViewPrefs> = {};
  if (isRecord(value.views)) {
    for (const [id, view] of Object.entries(value.views)) {
      const parsed = parseView(view);
      if (parsed) {
        views[id] = parsed;
      }
    }
  }

  return {
    favoriteIds: isStringArray(value.favoriteIds)
      ? [...new Set(value.favoriteIds)]
      : [],
    favoritesName:
      typeof value.favoritesName === "string" && value.favoritesName.trim()
        ? value.favoritesName.trim()
        : fallback.favoritesName,
    selectedSongId:
      typeof value.selectedSongId === "string" || value.selectedSongId === null
        ? value.selectedSongId
        : null,
    views,
  };
}

export function loadPrefs(): EditorPrefs {
  if (typeof window === "undefined") {
    return emptyPrefs();
  }
  try {
    const raw = window.localStorage.getItem(EDITOR_PREFS_KEY);
    if (!raw) {
      return emptyPrefs();
    }
    return parsePrefs(JSON.parse(raw) as unknown);
  } catch {
    return emptyPrefs();
  }
}

export function savePrefs(prefs: EditorPrefs): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(EDITOR_PREFS_KEY, JSON.stringify(prefs));
}
