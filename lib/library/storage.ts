import { createSeedLibrary } from "@/lib/library/seed"
import type { LibraryState, Song } from "@/lib/library/types"

export const LIBRARY_STORAGE_KEY = "brad-os-song-library"

function isSong(value: unknown): value is Song {
  if (!value || typeof value !== "object") {
    return false
  }
  const song = value as Song
  return (
    typeof song.id === "string" &&
    typeof song.title === "string" &&
    Array.isArray(song.sections)
  )
}

export function isLibraryState(value: unknown): value is LibraryState {
  if (!value || typeof value !== "object") {
    return false
  }
  const library = value as LibraryState
  return (
    Array.isArray(library.collections) &&
    Array.isArray(library.songs) &&
    library.songs.every(isSong)
  )
}

export function loadLibrary(): LibraryState {
  if (typeof window === "undefined") {
    return createSeedLibrary()
  }

  try {
    const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY)
    if (!raw) {
      return createSeedLibrary()
    }
    const parsed: unknown = JSON.parse(raw)
    if (!isLibraryState(parsed)) {
      return createSeedLibrary()
    }
    return parsed
  } catch {
    return createSeedLibrary()
  }
}

export function saveLibrary(library: LibraryState): void {
  if (typeof window === "undefined") {
    return
  }
  window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(library))
}

export function exportLibraryJson(library: LibraryState): string {
  return JSON.stringify(library, null, 2)
}

export function importLibraryJson(raw: string): LibraryState {
  const parsed: unknown = JSON.parse(raw)
  if (!isLibraryState(parsed)) {
    throw new Error("That file is not a song library export.")
  }
  return parsed
}
