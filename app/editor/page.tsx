import { SongLibraryApp } from "@/components/song-library/song-library-app";
import { readDrafts } from "@/lib/editor/drafts-file";
import { readCatalog } from "@/lib/published/files";

export default async function EditorPage() {
  const [catalog, drafts] = await Promise.all([readCatalog(), readDrafts()]);
  return <SongLibraryApp initialCatalog={catalog} initialDrafts={drafts} />;
}
