import { editorRunsLocally } from "@/lib/editor-local";
import { publishSong, publishSongs } from "@/lib/published/catalog";
import type { Collection, Song } from "@/lib/library/types";

function isSong(value: unknown): value is Song {
  if (!value || typeof value !== "object") {
    return false;
  }
  const song = value as Partial<Song>;
  return (
    typeof song.id === "string" &&
    typeof song.title === "string" &&
    typeof song.originalKey === "string" &&
    Array.isArray(song.originalSections)
  );
}

function isCollectionArray(value: unknown): value is Collection[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.name === "string",
    )
  );
}

export async function POST(request: Request) {
  if (!editorRunsLocally()) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a song to publish." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Send a song to publish." }, { status: 400 });
  }

  const collections =
    "collections" in body && isCollectionArray(body.collections)
      ? body.collections
      : [];

  try {
    if ("songs" in body) {
      if (!Array.isArray(body.songs) || !body.songs.every(isSong)) {
        return Response.json(
          { error: "Send songs to publish." },
          { status: 400 },
        );
      }
      if (body.songs.length === 0) {
        return Response.json(
          { error: "No unpublished songs to publish." },
          { status: 400 },
        );
      }
      const published = await publishSongs(body.songs, collections);
      return Response.json({ songs: published });
    }

    if (!("song" in body) || !isSong(body.song)) {
      return Response.json(
        { error: "Send a song to publish." },
        { status: 400 },
      );
    }

    const published = await publishSong(body.song, collections);
    return Response.json({ song: published });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not publish that song.",
      },
      { status: 500 },
    );
  }
}
