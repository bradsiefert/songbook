import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";

function songsDir(root: string): string {
  return path.join(root, "content/songs");
}

function identifier(filename: string): string {
  const base = filename.replace(/\.json$/i, "");
  const cleaned = base.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^(\d)/, "_$1");
  return `song_${cleaned || "chart"}`;
}

export async function writeSongIndex(root = process.cwd()): Promise<void> {
  const dir = songsDir(root);
  const entries = (await readdir(dir))
    .filter((name) => name.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b));

  const imports = entries
    .map((name) => `import ${identifier(name)} from "./${name}";`)
    .join("\n");
  const list = entries.map((name) => identifier(name)).join(", ");

  const source = `import type { BundledSong } from "@/lib/import/types";
${imports ? `\n${imports}\n` : ""}
export const BUNDLED_SONGS: BundledSong[] = [${list}];
`;

  await writeFile(path.join(dir, "index.ts"), source);
}
