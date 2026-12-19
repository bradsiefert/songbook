import { cookies } from "next/headers";
import { EDITOR_COOKIE, requestHasEditorAccess } from "@/lib/editor-auth";
import { writePublishedKey } from "@/lib/published/catalog";

export async function POST(
  request: Request,
  context: { params: Promise<{ songId: string }> },
) {
  const cookieStore = await cookies();
  const allowed = await requestHasEditorAccess(
    cookieStore.get(EDITOR_COOKIE)?.value,
  );
  if (!allowed) {
    return Response.json({ error: "Editor access required." }, { status: 401 });
  }

  const { songId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a key to publish." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("key" in body) ||
    typeof body.key !== "string" ||
    !("transposeOffset" in body) ||
    typeof body.transposeOffset !== "number"
  ) {
    return Response.json({ error: "Send a key to publish." }, { status: 400 });
  }

  const updated = await writePublishedKey(songId, {
    key: body.key,
    transposeOffset: body.transposeOffset,
  });
  if (!updated) {
    return Response.json({ error: "Song is not published." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
