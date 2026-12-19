import { PublicSongList } from "@/components/song-library/public-song-list";
import { readPublishedCatalog } from "@/lib/published/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const catalog = await readPublishedCatalog();
  return <PublicSongList catalog={catalog} />;
}
