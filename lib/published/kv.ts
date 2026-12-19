import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";

const STORE_NAME = "songbook-published";
const LOCAL_DIR = path.join(process.cwd(), ".data", "published");

type KeyValueStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
};

function localPath(key: string): string {
  return path.join(LOCAL_DIR, `${key}.json`);
}

const localStore: KeyValueStore = {
  async get(key) {
    try {
      return await readFile(localPath(key), "utf8");
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return null;
      }
      throw error;
    }
  },
  async set(key, value) {
    await mkdir(LOCAL_DIR, { recursive: true });
    await writeFile(localPath(key), value, "utf8");
  },
};

function blobsStore(): KeyValueStore {
  const store = getStore({ name: STORE_NAME, consistency: "strong" });
  return {
    async get(key) {
      return store.get(key, { type: "text" });
    },
    async set(key, value) {
      await store.set(key, value);
    },
  };
}

function shouldUseBlobs(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      process.env.NETLIFY_LOCAL,
  );
}

export function getPublishedStore(): KeyValueStore {
  if (!shouldUseBlobs()) {
    return localStore;
  }

  try {
    return blobsStore();
  } catch {
    return localStore;
  }
}
