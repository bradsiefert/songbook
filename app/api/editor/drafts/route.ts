import { editorRunsLocally } from "@/lib/editor-local";
import { parseDrafts, pruneDrafts } from "@/lib/editor/drafts-model";
import { readDrafts, writeDrafts } from "@/lib/editor/drafts-file";
import { readCatalog } from "@/lib/published/files";

export async function GET() {
  if (!editorRunsLocally()) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }
  const [catalog, drafts] = await Promise.all([readCatalog(), readDrafts()]);
  return Response.json(pruneDrafts(drafts, catalog));
}

export async function PUT(request: Request) {
  if (!editorRunsLocally()) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send drafts to save." }, { status: 400 });
  }

  const drafts = parseDrafts(body);
  if (!drafts) {
    return Response.json({ error: "Send drafts to save." }, { status: 400 });
  }

  const catalog = await readCatalog();
  const saved = await writeDrafts(pruneDrafts(drafts, catalog));
  return Response.json(saved);
}
