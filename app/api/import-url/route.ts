import { editorRunsLocally } from "@/lib/editor-local";
import { fetchImportPage } from "@/lib/import/fetch-page";

export async function POST(request: Request) {
  if (!editorRunsLocally()) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a URL to import." }, { status: 400 });
  }

  const url =
    body &&
    typeof body === "object" &&
    "url" in body &&
    typeof body.url === "string"
      ? body.url.trim()
      : "";
  if (!url) {
    return Response.json({ error: "Send a URL to import." }, { status: 400 });
  }

  try {
    const page = await fetchImportPage(url);
    return Response.json(page);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "That page could not be read. Save the page as HTML, PDF, or Pages and import the file.",
      },
      { status: 422 },
    );
  }
}
