"use client";

import { useSyncExternalStore } from "react";

const NARROW_VIEWPORT_QUERY = "(width < 64rem)";

function subscribeNarrowViewport(onStoreChange: () => void): () => void {
  const media = window.matchMedia(NARROW_VIEWPORT_QUERY);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getNarrowViewportSnapshot(): boolean {
  return window.matchMedia(NARROW_VIEWPORT_QUERY).matches;
}

function getNarrowViewportServerSnapshot(): boolean {
  return false;
}

export function useNarrowViewport(): boolean {
  return useSyncExternalStore(
    subscribeNarrowViewport,
    getNarrowViewportSnapshot,
    getNarrowViewportServerSnapshot,
  );
}
