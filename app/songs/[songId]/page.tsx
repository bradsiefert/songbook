import { notFound } from "next/navigation";
import { PublicSongPage } from "@/components/song-library/public-song-page";
import { readPublishedSong } from "@/lib/published/catalog";

export const dynamic = "force-dynamic";

export default async function SongPage({
  params,
}: {
  params: Promise<{ songId: string }>;
}) {
  const { songId } = await params;
  const view = await readPublishedSong(songId);
  if (!view) {
    notFound();
  }
  return <PublicSongPage song={view.song} />;
}
