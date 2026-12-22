import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { editorRunsLocally } from "@/lib/editor-local";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsEditor =
    pathname === "/editor" ||
    pathname.startsWith("/editor/") ||
    pathname === "/api/import-url" ||
    pathname === "/api/published/publish" ||
    pathname === "/api/published/collections" ||
    pathname === "/api/published/site" ||
    (pathname.startsWith("/api/published/") &&
      (pathname.endsWith("/key") || pathname.endsWith("/title")));

  if (!needsEditor) {
    return NextResponse.next();
  }

  if (!editorRunsLocally()) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    return new NextResponse("Not found.", { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/editor",
    "/editor/:path*",
    "/api/import-url",
    "/api/published/publish",
    "/api/published/collections",
    "/api/published/site",
    "/api/published/:songId/key",
    "/api/published/:songId/title",
  ],
};
