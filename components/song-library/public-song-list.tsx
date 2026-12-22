"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { ThemeSelector } from "@/components/song-library/theme-selector";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { startingKeyLabel } from "@/lib/chords/keys";
import { isOverlayOpen, isTypingTarget } from "@/lib/keyboard/guards";
import {
  SEARCH_FOCUS_EVENT,
  consumeSearchFocusPending,
  focusSearchField,
} from "@/lib/keyboard/search-focus";
import { songMatches } from "@/lib/library/search";
import {
  publishedListHref,
  resolvedSongbookId,
} from "@/lib/published/list-params";
import {
  comparePublishedSongs,
  orderedPublishedSongs,
  songsInCollection,
} from "@/lib/published/order";
import type { PublishedSongList } from "@/lib/published/types";

function listParamsFromSearch(
  search: string,
  collectionIds: readonly string[],
): { query: string; bookId: string } {
  const params = new URLSearchParams(search);
  return {
    query: params.get("q") ?? "",
    bookId: resolvedSongbookId(params.get("book") ?? "", collectionIds),
  };
}

export function PublicSongList({ catalog }: { catalog: PublishedSongList }) {
  const searchParams = useSearchParams();
  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const collectionIds = useMemo(
    () => catalog.collections.map((collection) => collection.id),
    [catalog.collections],
  );
  const urlQuery = searchParams.get("q") ?? "";
  const urlBook = resolvedSongbookId(
    searchParams.get("book") ?? "",
    collectionIds,
  );
  const [query, setQuery] = useState(urlQuery);
  const [bookId, setBookId] = useState(urlBook);
  const deferredQuery = useDeferredValue(query);

  const selectedBook = catalog.collections.find(
    (collection) => collection.id === bookId,
  );
  const catalogSongs = useMemo(() => orderedPublishedSongs(catalog), [catalog]);
  const bookSongs = useMemo(
    () => (bookId ? songsInCollection(catalogSongs, bookId) : catalogSongs),
    [bookId, catalogSongs],
  );
  const matchingSongs = useMemo(
    () =>
      bookSongs
        .filter((song) => songMatches(song, deferredQuery, catalog.collections))
        .sort(comparePublishedSongs),
    [bookSongs, catalog.collections, deferredQuery],
  );
  const trimmedQuery = deferredQuery.trim();
  const searching = trimmedQuery.length > 0;
  const filtering = Boolean(selectedBook);
  const resultLabel =
    matchingSongs.length === 1 ? "1 song" : `${matchingSongs.length} songs`;
  const liveLabel = (() => {
    if (catalog.songs.length === 0) {
      return "";
    }
    if (searching && selectedBook) {
      return `${resultLabel} match ${trimmedQuery} in ${selectedBook.name}`;
    }
    if (searching) {
      return `${resultLabel} match ${trimmedQuery}`;
    }
    if (selectedBook) {
      return `${resultLabel} in ${selectedBook.name}`;
    }
    return resultLabel;
  })();

  useEffect(() => {
    const live = liveRef.current;
    if (!live) {
      return;
    }
    live.textContent = liveLabel;
  }, [liveLabel]);

  useEffect(() => {
    const syncFromLocation = () => {
      const next = listParamsFromSearch(
        window.location.search,
        collectionIds,
      );
      setQuery(next.query);
      setBookId(next.bookId);
    };
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, [collectionIds]);

  useEffect(() => {
    if (consumeSearchFocusPending()) {
      focusSearchField(searchRef.current);
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        !event.shiftKey &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        if (isTypingTarget(event.target) || isOverlayOpen()) {
          return;
        }
        event.preventDefault();
        focusSearchField(searchRef.current);
        return;
      }
      if (event.key.toLowerCase() !== "k") {
        return;
      }
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) {
        return;
      }
      event.preventDefault();
      focusSearchField(searchRef.current);
    };

    const onFocusSearch = () => {
      focusSearchField(searchRef.current);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(SEARCH_FOCUS_EVENT, onFocusSearch);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(SEARCH_FOCUS_EVENT, onFocusSearch);
    };
  }, []);

  const replaceList = (nextQuery: string, nextBook: string) => {
    setQuery(nextQuery);
    setBookId(nextBook);
    window.history.replaceState(
      window.history.state,
      "",
      publishedListHref(nextQuery, nextBook),
    );
  };

  const emptyTitle = searching ? "No Songs Match" : "No Songs In This Songbook";
  const emptyDescription = searching
    ? selectedBook
      ? `Nothing in ${selectedBook.name} matches “${trimmedQuery}”.`
      : `Nothing in the songbook matches “${trimmedQuery}”.`
    : `No published songs in ${selectedBook?.name ?? "this songbook"}.`;

  return (
    <div className="public-songbook">
      <a className="skip-link" href="#main-content">
        Skip to Main Content
      </a>
      <header className="public-songbook-header">
        <div className="public-songbook-brand">
          <SongbookMark className="size-6" />
          <h1 id="songbook-heading">Brad&apos;s Songbook</h1>
        </div>
        {catalog.songs.length > 0 ? (
          <search className="public-songbook-search">
            <form
              action="/"
              method="get"
              onSubmit={(event) => {
                event.preventDefault();
                replaceList(query, bookId);
              }}
            >
              <Label className="sr-only" htmlFor={searchId}>
                Search Songs
              </Label>
              <InputGroup>
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  ref={searchRef}
                  id={searchId}
                  name="q"
                  type="search"
                  value={query}
                  onChange={(event) => replaceList(event.target.value, bookId)}
                  placeholder="Search songs and songbooks"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </InputGroup>
              {bookId ? (
                <input type="hidden" name="book" value={bookId} />
              ) : null}
            </form>
          </search>
        ) : null}
        <ThemeSelector size="icon" />
      </header>

      <div className="public-songbook-body">
        {catalog.songs.length > 0 && catalog.collections.length > 0 ? (
          <nav className="public-songbook-nav" aria-label="Songbooks">
            <Button
              variant="ghost"
              className="public-songbook-book"
              aria-current={bookId ? undefined : "true"}
              onClick={() => replaceList(query, "")}
            >
              All Songs
              <span>{catalog.songs.length}</span>
            </Button>
            {catalog.collections.map((collection) => (
              <Button
                key={collection.id}
                variant="ghost"
                className="public-songbook-book"
                aria-current={bookId === collection.id ? "true" : undefined}
                onClick={() => replaceList(query, collection.id)}
              >
                {collection.name}
                <span>
                  {songsInCollection(catalog.songs, collection.id).length}
                </span>
              </Button>
            ))}
          </nav>
        ) : null}

        <main id="main-content" tabIndex={-1} className="public-songbook-main">
          <p ref={liveRef} className="sr-only" aria-live="polite" />

          {catalog.songs.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No Published Songs</EmptyTitle>
                <EmptyDescription>
                  Published songs will show up here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : matchingSongs.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{emptyTitle}</EmptyTitle>
                <EmptyDescription>{emptyDescription}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                {searching ? (
                  <Button
                    variant="outline"
                    onClick={() => replaceList("", bookId)}
                  >
                    Clear Search
                  </Button>
                ) : null}
                {filtering ? (
                  <Button
                    variant="outline"
                    onClick={() => replaceList(query, "")}
                  >
                    Clear Filter
                  </Button>
                ) : null}
              </EmptyContent>
            </Empty>
          ) : (
            <>
              <p className="public-song-count">{resultLabel}</p>
              <Table className="public-song-table">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Title</TableHead>
                    <TableHead scope="col">Artist</TableHead>
                    <TableHead scope="col">Key</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matchingSongs.map((song) => (
                    <TableRow key={song.id}>
                      <TableCell>
                        <Link
                          href={`/songs/${song.id}`}
                          className="public-song-row-link"
                          transitionTypes={["nav-forward"]}
                        >
                          {song.title}
                        </Link>
                      </TableCell>
                      <TableCell className="public-song-artist">
                        {song.artist.trim() || "Unknown Artist"}
                      </TableCell>
                      <TableCell className="public-song-key">
                        {startingKeyLabel(song.key)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
