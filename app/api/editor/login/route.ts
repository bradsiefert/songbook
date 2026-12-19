import { cookies } from "next/headers";
import {
  EDITOR_COOKIE,
  editorAuthRequired,
  editorPassword,
  editorSessionToken,
} from "@/lib/editor-auth";

export async function POST(request: Request) {
  if (!editorAuthRequired()) {
    return Response.json({ ok: true });
  }

  const password = editorPassword();
  if (!password) {
    return Response.json(
      { error: "Editor password is not configured." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Send the editor password." },
      { status: 400 },
    );
  }

  const submitted =
    body &&
    typeof body === "object" &&
    "password" in body &&
    typeof body.password === "string"
      ? body.password
      : "";

  if (submitted !== password) {
    return Response.json(
      { error: "That password did not match." },
      { status: 401 },
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(EDITOR_COOKIE, await editorSessionToken(password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return Response.json({ ok: true });
}
