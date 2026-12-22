import { Suspense } from "react";
import Loading from "@/app/loading";
import { PublicSongList } from "@/components/song-library/public-song-list";
import { readPublishedSongList } from "@/lib/published/catalog";

export default async function HomePage() {
  const catalog = await readPublishedSongList();
  return (
    <Suspense fallback={<Loading />}>
      <PublicSongList catalog={catalog} />
    </Suspense>
  );
}
