import { PublicSongList } from "@/components/song-library/public-song-list";
import { readPublishedCatalog } from "@/lib/published/catalog";
import {
  firstSearchParam,
  resolvedSongbookId,
} from "@/lib/published/list-params";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    book?: string | string[];
  }>;
}) {
  const catalog = await readPublishedCatalog();
  const params = await searchParams;
  const initialQuery = firstSearchParam(params.q);
  const initialBook = resolvedSongbookId(
    firstSearchParam(params.book),
    catalog.collections.map((collection) => collection.id),
  );

  return (
    <PublicSongList
      catalog={catalog}
      initialQuery={initialQuery}
      initialBook={initialBook}
    />
  );
}
