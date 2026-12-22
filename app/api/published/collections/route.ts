import { editorRunsLocally } from "@/lib/editor-local";
import type { Collection } from "@/lib/library/types";
import { writePublishedCollections } from "@/lib/published/catalog";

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
    return Response.json(
      { error: "Send songbooks to publish." },
      { status: 400 },
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("collections" in body) ||
    !isCollectionArray(body.collections)
  ) {
    return Response.json(
      { error: "Send songbooks to publish." },
      { status: 400 },
    );
  }

  const collections = await writePublishedCollections(body.collections);
  return Response.json({ collections });
}
