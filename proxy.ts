import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  EDITOR_COOKIE,
  editorAuthRequired,
  requestHasEditorAccess,
} from "@/lib/editor-auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsEditor =
    pathname === "/editor" ||
    pathname.startsWith("/editor/") ||
    pathname === "/api/import-url" ||
    pathname === "/api/published/publish" ||
    pathname === "/api/published/collections" ||
    (pathname.startsWith("/api/published/") &&
      (pathname.endsWith("/key") || pathname.endsWith("/title")));

  if (!needsEditor || pathname === "/editor/login") {
    return NextResponse.next();
  }

  if (!editorAuthRequired()) {
    return NextResponse.next();
  }

  const allowed = await requestHasEditorAccess(
    request.cookies.get(EDITOR_COOKIE)?.value,
  );
  if (allowed) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Editor access required." },
      { status: 401 },
    );
  }

  const loginUrl = new URL("/editor/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/editor",
    "/editor/:path*",
    "/api/import-url",
    "/api/published/publish",
    "/api/published/collections",
    "/api/published/:songId/key",
    "/api/published/:songId/title",
  ],
};
