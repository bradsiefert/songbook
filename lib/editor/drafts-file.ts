import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { emptyDrafts, parseDrafts } from "@/lib/editor/drafts-model";
import type { Drafts } from "@/lib/editor/types";

function draftsPath(root: string): string {
  return path.join(root, ".data/drafts.json");
}

let writeQueue: Promise<void> = Promise.resolve();

export async function readDrafts(root = process.cwd()): Promise<Drafts> {
  try {
    const raw = await readFile(draftsPath(root), "utf8");
    return parseDrafts(JSON.parse(raw) as unknown) ?? emptyDrafts();
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return emptyDrafts();
    }
    throw error;
  }
}

async function writeDraftsNow(drafts: Drafts, root: string): Promise<Drafts> {
  const filePath = draftsPath(root);
  await mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(drafts, null, 2)}\n`);
  await rename(tempPath, filePath);
  return drafts;
}

export function writeDrafts(
  drafts: Drafts,
  root = process.cwd(),
): Promise<Drafts> {
  const next = writeQueue.then(() => writeDraftsNow(drafts, root));
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}
