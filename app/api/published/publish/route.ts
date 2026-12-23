import { editorRunsLocally } from "@/lib/editor-local";
import { publishEditorDrafts } from "@/lib/editor/publish";

export async function POST(request: Request) {
  if (!editorRunsLocally()) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  let songId: string | undefined;
  try {
    const body: unknown = await request.json();
    if (
      body &&
      typeof body === "object" &&
      "songId" in body &&
      typeof body.songId === "string"
    ) {
      songId = body.songId;
    }
  } catch {
    songId = undefined;
  }

  try {
    const result = await publishEditorDrafts({ songId });
    return Response.json(result);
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
