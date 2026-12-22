import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Loading from "@/app/songs/[songId]/loading";
import { PublicSongPage } from "@/components/song-library/public-song-page";
import {
  listPublishedSongIds,
  readPublishedSongView,
} from "@/lib/published/catalog";

export async function generateStaticParams() {
  const songIds = await listPublishedSongIds();
  return songIds.map((songId) => ({ songId }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ songId: string }>;
}): Promise<Metadata> {
  const { songId } = await params;
  const view = await readPublishedSongView(songId);
  if (!view) {
    return { title: "Song Not Found · Brad's Songbook" };
  }
  return { title: `${view.song.title} · Brad's Songbook` };
}

export default async function SongPage({
  params,
}: {
  params: Promise<{ songId: string }>;
}) {
  const { songId } = await params;
  const view = await readPublishedSongView(songId);
  if (!view) {
    notFound();
  }
  return (
    <Suspense fallback={<Loading />}>
      <PublicSongPage
        publishedSong={view.song}
        neighborSongs={view.neighbors}
      />
    </Suspense>
  );
}
