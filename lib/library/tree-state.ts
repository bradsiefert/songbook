import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";

export const TREE_STATE_STORAGE_KEY = "brad-os-song-library-trees";
export const ALL_SONGS_TREE_ID = "all";

export type TreeOpenState = Record<string, boolean>;

const EMPTY_TREE_STATE: TreeOpenState = {};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

export function defaultTreeOpen(treeId: string): boolean {
  return treeId !== ALL_SONGS_TREE_ID && treeId !== FAVORITES_COLLECTION_ID;
}

export function parseTreeOpenState(value: unknown): TreeOpenState {
  if (!isRecord(value)) {
    return {};
  }

  const state: TreeOpenState = {};
  for (const [treeId, open] of Object.entries(value)) {
    if (typeof open === "boolean") {
      state[treeId] = open;
    }
  }
  return state;
}

export function treeIsOpen(state: TreeOpenState, treeId: string): boolean {
  return state[treeId] ?? defaultTreeOpen(treeId);
}

function readStoredTreeState(): TreeOpenState {
  if (typeof window === "undefined") {
    return EMPTY_TREE_STATE;
  }

  try {
    const raw = window.localStorage.getItem(TREE_STATE_STORAGE_KEY);
    if (!raw) {
      return EMPTY_TREE_STATE;
    }
    return parseTreeOpenState(JSON.parse(raw) as unknown);
  } catch {
    return EMPTY_TREE_STATE;
  }
}

function writeStoredTreeState(state: TreeOpenState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(TREE_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep the in-memory state even if the browser blocks storage.
  }
}

let current: TreeOpenState = EMPTY_TREE_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function loadTreeState(): TreeOpenState {
  if (!loaded && typeof window !== "undefined") {
    current = readStoredTreeState();
    loaded = true;
  }
  return current;
}

export function subscribeTreeState(listener: () => void): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== TREE_STATE_STORAGE_KEY) {
      return;
    }
    try {
      current = parseTreeOpenState(
        event.newValue ? (JSON.parse(event.newValue) as unknown) : {},
      );
    } catch {
      current = {};
    }
    loaded = true;
    emit();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function getTreeStateSnapshot(): TreeOpenState {
  return loadTreeState();
}

export function getTreeStateServerSnapshot(): TreeOpenState {
  return EMPTY_TREE_STATE;
}

export function setTreeOpen(treeId: string, open: boolean): void {
  const next = { ...loadTreeState(), [treeId]: open };
  current = next;
  loaded = true;
  writeStoredTreeState(next);
  emit();
}
