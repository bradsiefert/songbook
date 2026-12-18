import { createSeedLibrary } from "@/lib/library/seed"
import {
  loadLibrary,
  saveLibrary,
} from "@/lib/library/storage"
import type { LibraryState } from "@/lib/library/types"

const serverSnapshot: LibraryState = createSeedLibrary()
let current: LibraryState = serverSnapshot
let loaded = false
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function subscribeLibrary(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getLibrarySnapshot(): LibraryState {
  if (!loaded && typeof window !== "undefined") {
    current = loadLibrary()
    loaded = true
  }
  return current
}

export function getLibraryServerSnapshot(): LibraryState {
  return serverSnapshot
}

export function setLibraryState(
  next: LibraryState | ((current: LibraryState) => LibraryState),
): void {
  current = typeof next === "function" ? next(getLibrarySnapshot()) : next
  loaded = true
  if (typeof window !== "undefined") {
    saveLibrary(current)
  }
  emit()
}
