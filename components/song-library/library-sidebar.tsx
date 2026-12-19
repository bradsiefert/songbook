"use client";

import {
  CaretDownIcon,
  DotsThreeIcon,
  FolderIcon,
  FolderPlusIcon,
  MagnifyingGlassIcon,
  MusicNoteIcon,
  MusicNotesPlusIcon,
  StarIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Group } from "@/components/ui/group";
import { Kbd } from "@/components/ui/kbd";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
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
        className="song-row-main flex w-full min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 pe-8 text-left text-sm hover:bg-sidebar-accent"
      >
        <MusicNoteIcon className="size-4 shrink-0 opacity-70" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{song.title}</span>
          {artist ? (
            <span className="song-row-artist text-muted-foreground block truncate text-xs font-normal">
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
            <DotsThreeIcon weight="bold" />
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
  label,
  icon,
  songs,
  selectedSongId,
  active,
  defaultOpen = false,
  onSelectGroup,
  onSelectSong,
  onEditSong,
  onDeleteSong,
  onToggleFavorite,
}: {
  label: string;
  icon: ReactNode;
  songs: Song[];
  selectedSongId: string | null;
  active: boolean;
  defaultOpen?: boolean;
  onSelectGroup: () => void;
  onSelectSong: (songId: string) => void;
  onEditSong: (songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger
        className={cn(
          "library-group-trigger flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sidebar-accent",
          active && "bg-sidebar-accent/60",
        )}
        onClick={onSelectGroup}
      >
        <CaretDownIcon className="library-group-caret size-3.5 opacity-70" />
        {icon}
        <span className="truncate font-medium">{label}</span>
      </CollapsibleTrigger>
      <CollapsiblePanel>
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
  selectedSongId,
  activeCollectionId,
  onOpenSearch,
  onSelectSong,
  onSelectAllSongs,
  onSelectCollection,
  onNewSong,
  onImportChart,
  onNewSongbook,
  onEditSong,
  onDeleteSong,
  onToggleFavorite,
}: {
  collections: Collection[];
  songs: Song[];
  selectedSongId: string | null;
  activeCollectionId: string | null;
  onOpenSearch: () => void;
  onSelectSong: (songId: string, collectionId: string | null) => void;
  onSelectAllSongs: () => void;
  onSelectCollection: (collectionId: string) => void;
  onNewSong: () => void;
  onImportChart: () => void;
  onNewSongbook: () => void;
  onEditSong: (songId: string, collectionId: string | null) => void;
  onDeleteSong: (songId: string) => void;
  onToggleFavorite: (songId: string) => void;
}) {
  const favorites = collections.find(
    (collection) => collection.id === FAVORITES_COLLECTION_ID,
  );
  const songbooks = collections.filter(
    (collection) => collection.id !== FAVORITES_COLLECTION_ID,
  );
  const favoriteSongs = songs.filter((song) =>
    song.collectionIds.includes(FAVORITES_COLLECTION_ID),
  );

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-center gap-2 px-1 text-sm font-medium">
          <SongbookMark className="size-5" />
          Songbook
        </div>
        <Button
          size="sm"
          variant="outline"
          className="w-full justify-between"
          onClick={onOpenSearch}
        >
          <span className="flex items-center gap-2">
            <MagnifyingGlassIcon />
            Search
          </span>
          <Kbd>⌘K</Kbd>
        </Button>
        <div className="flex gap-2">
          <Group className="min-w-0 flex-1">
            <Button
              size="sm"
              variant="outline"
              className="min-w-0 flex-1"
              onClick={onNewSong}
            >
              <MusicNotesPlusIcon />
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
                <CaretDownIcon />
              </MenuTrigger>
              <MenuPopup align="start">
                <MenuItem onClick={onImportChart}>
                  <UploadSimpleIcon />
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
            <FolderPlusIcon />
            New Songbook
          </Button>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1 px-2 pb-4">
          <SongGroup
            label="All Songs"
            icon={<MusicNoteIcon className="size-4 opacity-80" />}
            songs={songs}
            selectedSongId={selectedSongId}
            active={false}
            onSelectGroup={onSelectAllSongs}
            onSelectSong={(songId) => onSelectSong(songId, null)}
            onEditSong={(songId) => onEditSong(songId, null)}
            onDeleteSong={onDeleteSong}
            onToggleFavorite={onToggleFavorite}
          />

          {favorites ? (
            <SongGroup
              label={favorites.name}
              icon={<StarIcon className="size-4 opacity-80" />}
              songs={favoriteSongs}
              selectedSongId={selectedSongId}
              active={activeCollectionId === favorites.id}
              onSelectGroup={() => onSelectCollection(favorites.id)}
              onSelectSong={(songId) => onSelectSong(songId, favorites.id)}
              onEditSong={(songId) => onEditSong(songId, favorites.id)}
              onDeleteSong={onDeleteSong}
              onToggleFavorite={onToggleFavorite}
            />
          ) : null}

          {songbooks.map((collection) => {
            const collectionSongs = songs.filter((song) =>
              song.collectionIds.includes(collection.id),
            );

            return (
              <SongGroup
                key={collection.id}
                label={collection.name}
                icon={<FolderIcon className="size-4 opacity-80" />}
                songs={collectionSongs}
                selectedSongId={selectedSongId}
                active={activeCollectionId === collection.id}
                defaultOpen
                onSelectGroup={() => onSelectCollection(collection.id)}
                onSelectSong={(songId) => onSelectSong(songId, collection.id)}
                onEditSong={(songId) => onEditSong(songId, collection.id)}
                onDeleteSong={onDeleteSong}
                onToggleFavorite={onToggleFavorite}
              />
            );
          })}
        </div>
      </ScrollArea>
    </aside>
  );
}
