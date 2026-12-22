import { editorRunsLocally } from "@/lib/editor-local";
import { publishSongsToSite } from "@/lib/published/site";

export async function POST() {
  if (!editorRunsLocally()) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const result = await publishSongsToSite();
    return Response.json(result);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not publish to the site.",
      },
      { status: 500 },
    );
  }
}
