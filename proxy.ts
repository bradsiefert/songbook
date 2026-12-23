import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { editorRunsLocally } from "@/lib/editor-local";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsEditor =
    pathname === "/editor" ||
    pathname.startsWith("/editor/") ||
    pathname === "/api/import-url" ||
    pathname === "/api/editor/drafts" ||
    pathname === "/api/published/publish" ||
    pathname === "/api/published/site";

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
    "/api/editor/drafts",
    "/api/published/publish",
    "/api/published/site",
  ],
};
