import { readPublishedSong } from "@/lib/published/catalog";

export async function GET(
  _request: Request,
  context: { params: Promise<{ songId: string }> },
) {
  const { songId } = await context.params;
  const view = await readPublishedSong(songId);
  if (!view) {
    return Response.json({ error: "Song not found." }, { status: 404 });
  }
  return Response.json(view);
}
