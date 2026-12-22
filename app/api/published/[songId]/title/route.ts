import { editorRunsLocally } from "@/lib/editor-local";
import { updatePublishedSongTitle } from "@/lib/published/catalog";

export async function POST(
  request: Request,
  context: { params: Promise<{ songId: string }> },
) {
  if (!editorRunsLocally()) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const { songId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Send a title to publish." },
      { status: 400 },
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("title" in body) ||
    typeof body.title !== "string"
  ) {
    return Response.json(
      { error: "Send a title to publish." },
      { status: 400 },
    );
  }

  const updated = await updatePublishedSongTitle(songId, body.title);
  if (!updated) {
    return Response.json({ error: "Song is not published." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
