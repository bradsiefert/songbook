import Link from "next/link";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import type { PublishedCatalog } from "@/lib/published/types";

export function PublicSongList({ catalog }: { catalog: PublishedCatalog }) {
  const grouped = catalog.collections.map((collection) => ({
    collection,
    songs: catalog.songs.filter((song) =>
      song.collectionIds.includes(collection.id),
    ),
  }));
  const ungrouped = catalog.songs.filter(
    (song) =>
      !catalog.collections.some((collection) =>
        song.collectionIds.includes(collection.id),
      ),
  );

  return (
    <div className="public-songbook mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <header className="flex items-center gap-2 text-lg font-medium">
        <SongbookMark className="size-6" />
        <h1>Songbook</h1>
      </header>

      {catalog.songs.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No Published Songs</EmptyTitle>
            <EmptyDescription>
              Publish a chart from the editor to show it here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {grouped.map(({ collection, songs }) =>
            songs.length === 0 ? null : (
              <section key={collection.id} className="flex flex-col gap-2">
                <h2 className="text-base font-medium">{collection.name}</h2>
                <ul className="flex flex-col gap-1">
                  {songs.map((song) => (
                    <li key={`${collection.id}-${song.id}`}>
                      <Link
                        href={`/songs/${song.id}`}
                        className="hover:bg-accent flex flex-col rounded-lg px-3 py-2"
                      >
                        <span className="font-medium">{song.title}</span>
                        {song.artist.trim() ? (
                          <span className="text-muted-foreground text-sm">
                            {song.artist}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ),
          )}
          {ungrouped.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h2 className="text-base font-medium">All Songs</h2>
              <ul className="flex flex-col gap-1">
                {ungrouped.map((song) => (
                  <li key={song.id}>
                    <Link
                      href={`/songs/${song.id}`}
                      className="hover:bg-accent flex flex-col rounded-lg px-3 py-2"
                    >
                      <span className="font-medium">{song.title}</span>
                      {song.artist.trim() ? (
                        <span className="text-muted-foreground text-sm">
                          {song.artist}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
