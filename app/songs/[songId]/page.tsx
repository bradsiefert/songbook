import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSongPage } from "@/components/song-library/public-song-page";
import {
  readPublishedCatalog,
  readPublishedSong,
} from "@/lib/published/catalog";

function firstParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}

export async function generateStaticParams() {
  const catalog = await readPublishedCatalog();
  return catalog.songs.map((song) => ({ songId: song.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ songId: string }>;
}): Promise<Metadata> {
  const { songId } = await params;
  const view = await readPublishedSong(songId);
  if (!view) {
    return { title: "Song Not Found · Brad's Songbook" };
  }
  return { title: `${view.song.title} · Brad's Songbook` };
}

export default async function SongPage({
  params,
  searchParams,
}: {
  params: Promise<{ songId: string }>;
  searchParams: Promise<{ key?: string | string[] }>;
}) {
  const { songId } = await params;
  const view = await readPublishedSong(songId);
  if (!view) {
    notFound();
  }
  const query = await searchParams;
  return (
    <PublicSongPage
      publishedSong={view.song}
      catalogSongs={view.songs}
      initialKey={firstParam(query.key)}
    />
  );
}
