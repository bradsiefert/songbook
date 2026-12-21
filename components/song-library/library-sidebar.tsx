"use client";

import {
  BookPlus,
  ChevronRight,
  Ellipsis,
  FilePenLine,
  Library,
  ListMusic,
  Music,
  Plus,
  Search,
  Star,
  Upload,
} from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { SongHomeButton } from "@/components/song-library/song-home-button";
import { ThemeSelector } from "@/components/song-library/theme-selector";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Group } from "@/components/ui/group";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { isOverlayOpen, isTypingTarget } from "@/lib/keyboard/guards";
import {
  SEARCH_FOCUS_EVENT,
  focusSearchField,
} from "@/lib/keyboard/search-focus";
import { unpublishedSongs } from "@/lib/library/ops";
import { librarySongsMatchingQuery } from "@/lib/library/visible-songs";
import {
  FAVORITES_COLLECTION_ID,
  UNPUBLISHED_COLLECTION_ID,
} from "@/lib/library/seed";
import {
  ALL_SONGS_TREE_ID,
  getTreeStateServerSnapshot,
  getTreeStateSnapshot,
  setTreeOpen,
  subscribeTreeState,
  treeIsOpen,
} from "@/lib/library/tree-state";
import type { Collection, Song } from "@/lib/library/types";
import { cn } from "@/lib/utils";

function SongRow({
  song,
  selectedSongId,
  onSelectSong,
  onEditSong,
  onDeleteSong,
  onToggleFavorite,
}: {
  song: Song;
  selectedSongId: string | null;
  onSelectSong: (songId: string) => void;
  onEditSong: (songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
}) {
  const artist = song.artist.trim();
  const isFavorite = song.collectionIds.includes(FAVORITES_COLLECTION_ID);

  return (
    <li className="song-row">
      <button
        type="button"
        aria-current={selectedSongId === song.id ? "true" : undefined}
        onClick={() => onSelectSong(song.id)}
        className="song-row-main library-nav-item flex w-full min-w-0 items-center gap-2.5 px-2 py-1.5 pe-8 text-left text-sm"
      >
        <Music className="size-4 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold" title={song.title}>
            {song.title}
          </span>
          {artist ? (
            <span
              className="song-row-artist block truncate text-xs font-normal"
              title={artist}
            >
              {artist}
            </span>
          ) : null}
        </span>
      </button>
      <div className="song-row-actions">
        <Menu>
          <MenuTrigger
            render={
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label="Song Actions"
              />
            }
          >
            <Ellipsis />
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuItem onClick={() => onEditSong(song.id)}>Edit</MenuItem>
            <MenuItem onClick={() => onToggleFavorite(song.id)}>
              {isFavorite ? "Remove from Favorites" : "Add to Favorites"}
            </MenuItem>
            <MenuItem
              variant="destructive"
              onClick={() => onDeleteSong(song.id)}
            >
              Delete
            </MenuItem>
          </MenuPopup>
        </Menu>
      </div>
    </li>
  );
}

function SongGroup({
  treeId,
  label,
  icon,
  songs,
  selectedSongId,
  active,
  forceOpen = false,
  onSelectGroup,
  onSelectSong,
  onEditSong,
  onDeleteSong,
  onToggleFavorite,
  onRenameCollection,
  onDeleteCollection,
  header,
}: {
  treeId: string;
  label: string;
  icon: ReactNode;
  songs: Song[];
  selectedSongId: string | null;
  active: boolean;
  forceOpen?: boolean;
  onSelectGroup: () => void;
  onSelectSong: (songId: string) => void;
  onEditSong: (songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
  onRenameCollection?: () => void;
  onDeleteCollection?: () => void;
  header?: ReactNode;
}) {
  const treeState = useSyncExternalStore(
    subscribeTreeState,
    getTreeStateSnapshot,
    getTreeStateServerSnapshot,
  );
  const open = treeIsOpen(treeState, treeId);
  const hasCollectionActions = Boolean(
    onRenameCollection || onDeleteCollection,
  );

  return (
    <Collapsible
      open={forceOpen || open}
      onOpenChange={(nextOpen) => setTreeOpen(treeId, nextOpen)}
    >
      <div className={hasCollectionActions ? "collection-row" : undefined}>
        <CollapsibleTrigger
          aria-current={active ? "true" : undefined}
          className={cn(
            "library-group-trigger library-nav-item flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm",
            hasCollectionActions && "collection-row-main pe-8",
          )}
          onClick={onSelectGroup}
        >
          <ChevronRight className="library-group-caret size-3.5" />
          {icon}
          <span className="truncate font-semibold">{label}</span>
        </CollapsibleTrigger>
        {hasCollectionActions ? (
          <div className="collection-row-actions">
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Songbook Actions"
                  />
                }
              >
                <Ellipsis />
              </MenuTrigger>
              <MenuPopup align="end">
                {onRenameCollection ? (
                  <MenuItem onClick={onRenameCollection}>Rename</MenuItem>
                ) : null}
                {onDeleteCollection ? (
                  <MenuItem variant="destructive" onClick={onDeleteCollection}>
                    Delete
                  </MenuItem>
                ) : null}
              </MenuPopup>
            </Menu>
          </div>
        ) : null}
      </div>
      <CollapsiblePanel>
        {header}
        <ul className="library-song-list mb-1 flex flex-col gap-0.5">
          {songs.map((song) => (
            <SongRow
              key={song.id}
              song={song}
              selectedSongId={selectedSongId}
              onSelectSong={onSelectSong}
              onEditSong={onEditSong}
              onDeleteSong={onDeleteSong}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export function LibrarySidebar({
  collections,
  songs,
  publishedIds,
  publishedReady,
  selectedSongId,
  activeCollectionId,
  query,
  onQueryChange,
  onSelectSong,
  onSelectAllSongs,
  onSelectCollection,
  onNewSong,
  onImportChart,
  onNewSongbook,
  onEditSong,
  onDeleteSong,
  onToggleFavorite,
  onRenameCollection,
  onDeleteCollection,
  onPublishAll,
  publishing,
  className,
}: {
  collections: Collection[];
  songs: Song[];
  publishedIds: string[];
  publishedReady: boolean;
  selectedSongId: string | null;
  activeCollectionId: string | null;
  query: string;
  onQueryChange: (query: string) => void;
  className?: string;
  onSelectSong: (songId: string, collectionId: string | null) => void;
  onSelectAllSongs: () => void;
  onSelectCollection: (collectionId: string) => void;
  onNewSong: () => void;
  onImportChart: () => void;
  onNewSongbook: () => void;
  onEditSong: (songId: string, collectionId: string | null) => void;
  onDeleteSong: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
  onRenameCollection: (collectionId: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onPublishAll: () => void;
  publishing: boolean;
}) {
  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const searching = query.trim().length > 0;
  const favorites = collections.find(
    (collection) => collection.id === FAVORITES_COLLECTION_ID,
  );
  const songbooks = collections.filter(
    (collection) => collection.id !== FAVORITES_COLLECTION_ID,
  );
  const matchingSongs = librarySongsMatchingQuery(
    songs,
    query,
    collections,
    publishedIds,
    publishedReady,
  );
  const favoriteSongs = matchingSongs.filter((song) =>
    song.collectionIds.includes(FAVORITES_COLLECTION_ID),
  );
  const unpublished = publishedReady
    ? unpublishedSongs(matchingSongs, publishedIds)
    : [];
  const unpublishedCount = publishedReady
    ? unpublishedSongs(songs, publishedIds).length
    : 0;
  const selectedInSongs = (groupSongs: Song[]) =>
    groupSongs.some((song) => song.id === selectedSongId);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        document.activeElement === searchRef.current
      ) {
        event.preventDefault();
        onQueryChange("");
        return;
      }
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

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener(SEARCH_FOCUS_EVENT, onFocusSearch);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener(SEARCH_FOCUS_EVENT, onFocusSearch);
    };
  }, [onQueryChange]);

  return (
    <aside
      className={cn(
        "library-sidebar flex h-full w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground",
        className,
      )}
    >
      <div className="flex flex-col gap-2 p-3">
        <div className="library-brand">
          <Link
            href="/"
            className="flex items-center gap-2 px-1 text-sm font-medium"
          >
            <SongbookMark className="size-5" />
            Brad&apos;s Songbook
          </Link>
          <div className="library-brand-chrome">
            <SongHomeButton />
            <ThemeSelector />
          </div>
        </div>
        <search>
          <Label htmlFor={searchId} className="sr-only">
            Search
          </Label>
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchRef}
              id={searchId}
              type="search"
              size="sm"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search songs and songbooks"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
            />
          </InputGroup>
        </search>
        <div className="flex gap-2">
          <Group className="min-w-0 flex-1">
            <Button
              size="sm"
              variant="outline"
              className="min-w-0 flex-1"
              onClick={onNewSong}
            >
              <Plus />
              New Song
            </Button>
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label="New Song Menu"
                  />
                }
              >
                <ChevronRight className="rotate-90" />
              </MenuTrigger>
              <MenuPopup align="start">
                <MenuItem onClick={onImportChart}>
                  <Upload />
                  Import
                </MenuItem>
              </MenuPopup>
            </Menu>
          </Group>
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={onNewSongbook}
          >
            <BookPlus />
            New Songbook
          </Button>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1 px-2 pb-4">
          {searching && matchingSongs.length === 0 ? (
            <p className="text-muted-foreground px-2 py-3 text-sm">
              No songs found.
            </p>
          ) : (
            <>
              <SongGroup
                treeId={ALL_SONGS_TREE_ID}
                label="All Songs"
                icon={<ListMusic className="size-4" />}
                songs={matchingSongs}
                selectedSongId={selectedSongId}
                active={activeCollectionId === null && !selectedSongId}
                forceOpen={searching}
                onSelectGroup={onSelectAllSongs}
                onSelectSong={(songId) => onSelectSong(songId, null)}
                onEditSong={(songId) => onEditSong(songId, null)}
                onDeleteSong={onDeleteSong}
                onToggleFavorite={onToggleFavorite}
              />

              {favorites && (!searching || favoriteSongs.length > 0) ? (
                <SongGroup
                  treeId={favorites.id}
                  label={favorites.name}
                  icon={<Star className="size-4" />}
                  songs={favoriteSongs}
                  selectedSongId={selectedSongId}
                  active={
                    activeCollectionId === favorites.id &&
                    !selectedInSongs(favoriteSongs)
                  }
                  forceOpen={searching}
                  onSelectGroup={() => onSelectCollection(favorites.id)}
                  onSelectSong={(songId) => onSelectSong(songId, favorites.id)}
                  onEditSong={(songId) => onEditSong(songId, favorites.id)}
                  onDeleteSong={onDeleteSong}
                  onToggleFavorite={onToggleFavorite}
                  onRenameCollection={() => onRenameCollection(favorites.id)}
                />
              ) : null}

              {publishedReady && (!searching || unpublished.length > 0) ? (
                <SongGroup
                  treeId={UNPUBLISHED_COLLECTION_ID}
                  label="Unpublished"
                  icon={<FilePenLine className="size-4" />}
                  songs={unpublished}
                  selectedSongId={selectedSongId}
                  active={
                    activeCollectionId === UNPUBLISHED_COLLECTION_ID &&
                    !selectedInSongs(unpublished)
                  }
                  forceOpen={searching}
                  onSelectGroup={() =>
                    onSelectCollection(UNPUBLISHED_COLLECTION_ID)
                  }
                  onSelectSong={(songId) =>
                    onSelectSong(songId, UNPUBLISHED_COLLECTION_ID)
                  }
                  onEditSong={(songId) =>
                    onEditSong(songId, UNPUBLISHED_COLLECTION_ID)
                  }
                  onDeleteSong={onDeleteSong}
                  onToggleFavorite={onToggleFavorite}
                  header={
                    <div className="library-publish-all">
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        disabled={unpublishedCount === 0}
                        loading={publishing}
                        onClick={onPublishAll}
                      >
                        <Upload />
                        Publish All
                      </Button>
                    </div>
                  }
                />
              ) : null}

              {songbooks.map((collection) => {
                const collectionSongs = matchingSongs.filter((song) =>
                  song.collectionIds.includes(collection.id),
                );

                if (searching && collectionSongs.length === 0) {
                  return null;
                }

                return (
                  <SongGroup
                    key={collection.id}
                    treeId={collection.id}
                    label={collection.name}
                    icon={<Library className="size-4" />}
                    songs={collectionSongs}
                    selectedSongId={selectedSongId}
                    active={
                      activeCollectionId === collection.id &&
                      !selectedInSongs(collectionSongs)
                    }
                    forceOpen={searching}
                    onSelectGroup={() => onSelectCollection(collection.id)}
                    onSelectSong={(songId) =>
                      onSelectSong(songId, collection.id)
                    }
                    onEditSong={(songId) => onEditSong(songId, collection.id)}
                    onDeleteSong={onDeleteSong}
                    onToggleFavorite={onToggleFavorite}
                    onRenameCollection={() => onRenameCollection(collection.id)}
                    onDeleteCollection={() => onDeleteCollection(collection.id)}
                  />
                );
              })}
            </>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
