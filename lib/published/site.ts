import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const PUBLISH_PATHS = ["content/songs", "content/collections.json"];

async function git(args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync("git", args, {
      cwd: process.cwd(),
    });
    return stdout.trim();
  } catch (error) {
    const message =
      error &&
      typeof error === "object" &&
      "stderr" in error &&
      typeof error.stderr === "string" &&
      error.stderr.trim()
        ? error.stderr.trim()
        : error instanceof Error
          ? error.message
          : "Git command failed.";
    throw new Error(message);
  }
}

export async function publishSongsToSite(): Promise<{
  committed: boolean;
  pushed: boolean;
}> {
  await git(["rev-parse", "--is-inside-work-tree"]);

  try {
    await git(["remote", "get-url", "origin"]);
  } catch {
    throw new Error("Git remote origin is missing.");
  }

  await git(["add", "--", ...PUBLISH_PATHS]);

  const staged = await git([
    "diff",
    "--cached",
    "--name-only",
    "--",
    ...PUBLISH_PATHS,
  ]);
  let committed = false;
  if (staged) {
    await git([
      "commit",
      "-m",
      "Publish songbook charts.",
      "--",
      ...PUBLISH_PATHS,
    ]);
    committed = true;
  }

  await git(["push", "origin", "HEAD"]);
  return { committed, pushed: true };
}
