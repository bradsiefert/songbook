import Link from "next/link";
import type { ReactNode } from "react";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { Button } from "@/components/ui/button";

export function PublicStatusPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="public-status-page mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <a className="skip-link" href="#main-content">
        Skip to Main Content
      </a>
      <header className="flex items-center gap-2 text-lg font-medium">
        <SongbookMark className="size-6" />
        <p>Brad&apos;s Songbook</p>
      </header>
      <main id="main-content" tabIndex={-1} className="flex flex-col gap-4">
        <h1 id="status-heading" tabIndex={-1} className="text-2xl font-medium">
          {title}
        </h1>
        <p className="text-base">{description}</p>
        <div className="flex flex-wrap gap-2">
          {children}
          <Button variant="outline" render={<Link href="/" />}>
            Back to Brad&apos;s Songbook
          </Button>
        </div>
      </main>
    </div>
  );
}
