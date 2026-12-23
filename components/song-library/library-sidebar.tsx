"use client";

import { move } from "@dnd-kit/helpers";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import {
  BookPlus,
  ChevronDown,
  ChevronRight,
  Ellipsis,
  FilePenLine,
  FileText,
  Folder,
  FolderOpen,
  GripVertical,
  ListMusic,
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
  useState,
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/ui/menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { isOverlayOpen, isTypingTarget } from "@/lib/keyboard/guards";
import {
  SEARCH_FOCUS_EVENT,
  focusSearchField,
} from "@/lib/keyboard/search-focus";
import { hasPendingCatalogWork, unpublishedSongs } from "@/lib/editor/pending";
import type { Catalog } from "@/lib/editor/types";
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

const SONGBOOK_SORT_TYPE = "songbook";

function SongRow({
  song,
  songbooks,
  selectedSongId,
  onSelectSong,
  onEditSong,
  onDeleteSong,
  onToggleFavorite,
  onToggleSongbook,
}: {
  song: Song;
  songbooks: Collection[];
  selectedSongId: string | null;
  onSelectSong: (songId: string) => void;
  onEditSong: (songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
  onToggleSongbook: (
    songId: string,
    collectionId: string,
    included: boolean,
  ) => void;
}) {
  const artist = song.artist.trim();
  const isFavorite = song.collectionIds.includes(FAVORITES_COLLECTION_ID);

  return (
    <li className="song-row">
      <button
        type="button"
        aria-current={selectedSongId === song.id ? "true" : undefined}
        onClick={() => onSelectSong(song.id)}
        className="song-row-main library-nav-item flex w-full min-w-0 items-center gap-2.5 px-2.5 py-1.5 pe-8 text-left text-sm"
      >
        <FileText className="size-4 shrink-0" />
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
            <MenuSub>
              <MenuSubTrigger>Move to Songbook</MenuSubTrigger>
              <MenuSubPopup>
                {songbooks.length === 0 ? (
                  <div className="text-muted-foreground px-2 py-1.5 text-sm">
                    No songbooks yet.
                  </div>
                ) : (
                  songbooks.map((collection) => (
                    <MenuCheckboxItem
                      key={collection.id}
                      checked={song.collectionIds.includes(collection.id)}
                      className="data-checked:bg-primary/10 data-checked:data-highlighted:bg-primary/16"
                      onCheckedChange={(checked) =>
                        onToggleSongbook(
                          song.id,
                          collection.id,
                          checked === true,
                        )
                      }
                    >
                      {collection.name}
                    </MenuCheckboxItem>
                  ))
                )}
              </MenuSubPopup>
            </MenuSub>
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
  iconOpen,
  songs,
  songbooks,
  selectedSongId,
  active,
  forceOpen = false,
  collapseSongs = false,
  dragHandleRef,
  isDragging = false,
  onSelectGroup,
  onSelectSong,
  onEditSong,
  onDeleteSong,
  onToggleFavorite,
  onToggleSongbook,
  onRenameCollection,
  onDeleteCollection,
  header,
}: {
  treeId: string;
  label: string;
  icon: ReactNode;
  iconOpen?: ReactNode;
  songs: Song[];
  songbooks: Collection[];
  selectedSongId: string | null;
  active: boolean;
  forceOpen?: boolean;
  collapseSongs?: boolean;
  dragHandleRef?: (element: Element | null) => void;
  isDragging?: boolean;
  onSelectGroup: () => void;
  onSelectSong: (songId: string) => void;
  onEditSong: (songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
  onToggleSongbook: (
    songId: string,
    collectionId: string,
    included: boolean,
  ) => void;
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
  const sortable = dragHandleRef !== undefined;
  const hasCollectionActions = Boolean(
    onRenameCollection || onDeleteCollection || sortable,
  );
  const panelOpen = collapseSongs ? false : forceOpen || open;
  const groupIcon = panelOpen && iconOpen ? iconOpen : icon;

  return (
    <Collapsible
      open={panelOpen}
      onOpenChange={(nextOpen) => {
        if (collapseSongs) {
          return;
        }
        setTreeOpen(treeId, nextOpen);
      }}
    >
      <div
        className={cn(
          "library-group-row",
          hasCollectionActions && "collection-row",
          sortable && "collection-row-sortable",
          isDragging && "collection-row-dragging",
        )}
      >
        <div className="library-group-leading">
          {sortable ? (
            <button
              type="button"
              ref={dragHandleRef}
              className="collection-row-handle"
              aria-label={`Reorder ${label}`}
            >
              <GripVertical className="size-3.5" />
            </button>
          ) : (
            <span className="library-group-leading-spacer" aria-hidden />
          )}
        </div>
        <CollapsibleTrigger
          aria-current={active ? "true" : undefined}
          className={cn(
            "library-group-trigger library-nav-item flex min-w-0 flex-1 items-center gap-1.5 py-1.5 pe-2 ps-1 text-left text-sm",
            hasCollectionActions && "collection-row-main pe-8",
          )}
          onClick={onSelectGroup}
        >
          <ChevronRight className="library-group-caret size-3.5 shrink-0" />
          <span className="inline-flex size-4 shrink-0 items-center justify-center">
            {groupIcon}
          </span>
          <span className="truncate font-semibold">{label}</span>
        </CollapsibleTrigger>
        {onRenameCollection || onDeleteCollection ? (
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
      <CollapsiblePanel className={forceOpen ? "duration-0" : undefined}>
        {header}
        <ul className="library-song-list mb-1 flex flex-col gap-0.5">
          {songs.map((song) => (
            <SongRow
              key={song.id}
              song={song}
              songbooks={songbooks}
              selectedSongId={selectedSongId}
              onSelectSong={onSelectSong}
              onEditSong={onEditSong}
              onDeleteSong={onDeleteSong}
              onToggleFavorite={onToggleFavorite}
              onToggleSongbook={onToggleSongbook}
            />
          ))}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}

function SortableSongGroup({
  id,
  index,
  ...props
}: {
  id: string;
  index: number;
} & Omit<
  Parameters<typeof SongGroup>[0],
  "dragHandleRef" | "isDragging" | "treeId"
>) {
  const { ref, handleRef, isDragging } = useSortable({
    id,
    index,
    type: SONGBOOK_SORT_TYPE,
    accept: SONGBOOK_SORT_TYPE,
  });

  return (
    <div ref={ref} className="collection-sortable-item">
      <SongGroup
        {...props}
        treeId={id}
        dragHandleRef={handleRef}
        isDragging={isDragging}
      />
    </div>
  );
}

export function LibrarySidebar({
  collections,
  songs,
  catalog,
  pendingDeleted,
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
  onToggleSongbook,
  onReorderSongbooks,
  onRenameCollection,
  onDeleteCollection,
  onPublishAll,
  onRestoreSong,
  publishing,
  onGoHome,
  className,
}: {
  collections: Collection[];
  songs: Song[];
  catalog: Catalog;
  pendingDeleted: Catalog["songs"];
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
  onToggleSongbook: (
    songId: string,
    collectionId: string,
    included: boolean,
  ) => void;
  onReorderSongbooks: (orderedSongbookIds: string[]) => void;
  onRenameCollection: (collectionId: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onPublishAll: () => void;
  onRestoreSong: (songId: string) => void;
  publishing: boolean;
  onGoHome: () => void;
}) {
  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const songbookDragOrderRef = useRef<string[] | null>(null);
  const [songbookDragOrder, setSongbookDragOrder] = useState<string[] | null>(
    null,
  );
  const searching = query.trim().length > 0;
  const favorites = collections.find(
    (collection) => collection.id === FAVORITES_COLLECTION_ID,
  );
  const songbooks = collections.filter(
    (collection) => collection.id !== FAVORITES_COLLECTION_ID,
  );
  const songbookIds = songbooks.map((collection) => collection.id);
  const orderedSongbooks = (songbookDragOrder ?? songbookIds).flatMap((id) => {
    const collection = songbooks.find((item) => item.id === id);
    return collection ? [collection] : [];
  });
  const reorderingSongbooks = songbookDragOrder !== null;
  const matchingSongs = librarySongsMatchingQuery(
    songs,
    query,
    collections,
    catalog,
  );
  const favoriteSongs = matchingSongs.filter((song) =>
    song.collectionIds.includes(FAVORITES_COLLECTION_ID),
  );
  const unpublished = unpublishedSongs(matchingSongs, catalog);
  const pendingWork = hasPendingCatalogWork(songs, collections, catalog);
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
            href="/editor"
            className="flex items-center gap-2 px-1 text-sm font-medium"
            onClick={onGoHome}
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
        <Menu>
          <MenuTrigger
            render={<Button size="sm" variant="outline" className="w-full" />}
          >
            <Plus />
            New Song
            <ChevronDown />
          </MenuTrigger>
          <MenuPopup align="start" className="w-(--anchor-width)">
            <MenuItem onClick={onNewSong}>
              <Plus />
              Blank Song
            </MenuItem>
            <MenuItem onClick={onImportChart}>
              <Upload />
              Import Chart
            </MenuItem>
            <MenuItem onClick={onNewSongbook}>
              <BookPlus />
              New Songbook
            </MenuItem>
          </MenuPopup>
        </Menu>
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
                songbooks={songbooks}
                selectedSongId={selectedSongId}
                active={activeCollectionId === null && !selectedSongId}
                forceOpen={searching}
                onSelectGroup={onSelectAllSongs}
                onSelectSong={(songId) => onSelectSong(songId, null)}
                onEditSong={(songId) => onEditSong(songId, null)}
                onDeleteSong={onDeleteSong}
                onToggleFavorite={onToggleFavorite}
                onToggleSongbook={onToggleSongbook}
              />

              {favorites && (!searching || favoriteSongs.length > 0) ? (
                <SongGroup
                  treeId={favorites.id}
                  label={favorites.name}
                  icon={<Star className="size-4" />}
                  songs={favoriteSongs}
                  songbooks={songbooks}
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
                  onToggleSongbook={onToggleSongbook}
                  onRenameCollection={() => onRenameCollection(favorites.id)}
                />
              ) : null}

              {!searching ||
              unpublished.length > 0 ||
              pendingDeleted.length > 0 ? (
                <SongGroup
                  treeId={UNPUBLISHED_COLLECTION_ID}
                  label="Unpublished"
                  icon={<FilePenLine className="size-4" />}
                  songs={unpublished}
                  songbooks={songbooks}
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
                  onToggleSongbook={onToggleSongbook}
                  header={
                    <div className="library-publish-all">
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        disabled={!pendingWork}
                        loading={publishing}
                        onClick={onPublishAll}
                      >
                        <Upload />
                        Publish All
                      </Button>
                      {pendingDeleted.length > 0 ? (
                        <ul className="text-muted-foreground mt-2 space-y-1 px-1 text-xs">
                          {pendingDeleted.map((song) => (
                            <li
                              key={song.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">
                                Removed: {song.title}
                              </span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => onRestoreSong(song.id)}
                              >
                                Undo
                              </Button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  }
                />
              ) : null}

              {searching ? (
                songbooks.map((collection) => {
                  const collectionSongs = matchingSongs.filter((song) =>
                    song.collectionIds.includes(collection.id),
                  );

                  if (collectionSongs.length === 0) {
                    return null;
                  }

                  return (
                    <SongGroup
                      key={collection.id}
                      treeId={collection.id}
                      label={collection.name}
                      icon={<Folder className="size-4" />}
                      iconOpen={<FolderOpen className="size-4" />}
                      songs={collectionSongs}
                      songbooks={songbooks}
                      selectedSongId={selectedSongId}
                      active={
                        activeCollectionId === collection.id &&
                        !selectedInSongs(collectionSongs)
                      }
                      forceOpen
                      onSelectGroup={() => onSelectCollection(collection.id)}
                      onSelectSong={(songId) =>
                        onSelectSong(songId, collection.id)
                      }
                      onEditSong={(songId) => onEditSong(songId, collection.id)}
                      onDeleteSong={onDeleteSong}
                      onToggleFavorite={onToggleFavorite}
                      onToggleSongbook={onToggleSongbook}
                      onRenameCollection={() =>
                        onRenameCollection(collection.id)
                      }
                      onDeleteCollection={() =>
                        onDeleteCollection(collection.id)
                      }
                    />
                  );
                })
              ) : (
                <DragDropProvider
                  onDragStart={() => {
                    songbookDragOrderRef.current = songbookIds;
                    setSongbookDragOrder(songbookIds);
                  }}
                  onDragOver={(event) => {
                    setSongbookDragOrder((current) => {
                      const next = current ? move(current, event) : current;
                      songbookDragOrderRef.current = next;
                      return next;
                    });
                  }}
                  onDragEnd={(event) => {
                    const nextOrder = songbookDragOrderRef.current;
                    songbookDragOrderRef.current = null;
                    setSongbookDragOrder(null);
                    if (
                      event.canceled ||
                      !nextOrder ||
                      !nextOrder.some((id, index) => id !== songbookIds[index])
                    ) {
                      return;
                    }
                    onReorderSongbooks(nextOrder);
                  }}
                >
                  {orderedSongbooks.map((collection, index) => {
                    const collectionSongs = matchingSongs.filter((song) =>
                      song.collectionIds.includes(collection.id),
                    );

                    return (
                      <SortableSongGroup
                        key={collection.id}
                        id={collection.id}
                        index={index}
                        label={collection.name}
                        icon={<Folder className="size-4" />}
                        iconOpen={<FolderOpen className="size-4" />}
                        songs={collectionSongs}
                        songbooks={songbooks}
                        selectedSongId={selectedSongId}
                        active={
                          activeCollectionId === collection.id &&
                          !selectedInSongs(collectionSongs)
                        }
                        collapseSongs={reorderingSongbooks}
                        onSelectGroup={() => onSelectCollection(collection.id)}
                        onSelectSong={(songId) =>
                          onSelectSong(songId, collection.id)
                        }
                        onEditSong={(songId) =>
                          onEditSong(songId, collection.id)
                        }
                        onDeleteSong={onDeleteSong}
                        onToggleFavorite={onToggleFavorite}
                        onToggleSongbook={onToggleSongbook}
                        onRenameCollection={() =>
                          onRenameCollection(collection.id)
                        }
                        onDeleteCollection={() =>
                          onDeleteCollection(collection.id)
                        }
                      />
                    );
                  })}
                </DragDropProvider>
              )}
            </>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
