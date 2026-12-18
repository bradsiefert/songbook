"use client";

import {
  CaretDownIcon,
  DotsThreeIcon,
  FolderIcon,
  MusicNoteIcon,
} from "@phosphor-icons/react";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Collection, Song } from "@/lib/library/types";
import { cn } from "@/lib/utils";

function songMatches(
  song: Song,
  query: string,
  collections: Collection[],
): boolean {
  if (!query) {
    return true;
  }
  const songbookNames = collections
    .filter((collection) => song.collectionIds.includes(collection.id))
    .map((collection) => collection.name.toLowerCase());
  return (
    song.title.toLowerCase().includes(query) ||
    song.artist.toLowerCase().includes(query) ||
    songbookNames.some((name) => name.includes(query))
  );
}

function SongRow({
  song,
  selectedSongId,
  onSelectSong,
  onEditSong,
  onDeleteSong,
}: {
  song: Song;
  selectedSongId: string | null;
  onSelectSong: (songId: string) => void;
  onEditSong: (songId: string) => void;
  onDeleteSong: (songId: string) => void;
}) {
  const artist = song.artist.trim();

  return (
    <li className="song-row">
      <button
        type="button"
        onClick={() => onSelectSong(song.id)}
        className={cn(
          "song-row-main flex w-full min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 pe-8 text-left text-sm hover:bg-sidebar-accent",
          selectedSongId === song.id &&
            "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
        )}
      >
        <MusicNoteIcon className="size-3.5 opacity-70" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{song.title}</span>
          {artist ? (
            <span className="text-muted-foreground block truncate text-xs font-normal">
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

export function LibrarySidebar({
  collections,
  songs,
  selectedSongId,
  activeCollectionId,
  query,
  onQueryChange,
  onSelectSong,
  onSelectAllSongs,
  onSelectCollection,
  onNewSong,
  onNewSongbook,
  onEditSong,
  onDeleteSong,
}: {
  collections: Collection[];
  songs: Song[];
  selectedSongId: string | null;
  activeCollectionId: string | null;
  query: string;
  onQueryChange: (value: string) => void;
  onSelectSong: (songId: string, collectionId: string | null) => void;
  onSelectAllSongs: () => void;
  onSelectCollection: (collectionId: string) => void;
  onNewSong: () => void;
  onNewSongbook: () => void;
  onEditSong: (songId: string, collectionId: string | null) => void;
  onDeleteSong: (songId: string) => void;
}) {
  const normalized = query.trim().toLowerCase();
  const allSongs = songs.filter((song) =>
    songMatches(song, normalized, collections),
  );

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-center gap-2 px-1 text-sm font-medium">
          <SongbookMark className="size-5" />
          Songbook
        </div>
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search songs and songbooks"
          aria-label="Search Songs"
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={onNewSong}
          >
            New Song
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={onNewSongbook}
          >
            New Songbook
          </Button>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1 px-2 pb-4">
          {normalized && allSongs.length === 0 ? null : (
            <Collapsible defaultOpen>
              <CollapsibleTrigger
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sidebar-accent",
                  activeCollectionId === null && "bg-sidebar-accent/60",
                )}
                onClick={onSelectAllSongs}
              >
                <CaretDownIcon className="size-3.5 opacity-70" />
                <MusicNoteIcon className="size-4 opacity-80" />
                <span className="truncate font-medium">All Songs</span>
              </CollapsibleTrigger>
              <CollapsiblePanel>
                <ul className="mb-1 ml-4 flex flex-col gap-0.5">
                  {allSongs.map((song) => (
                    <SongRow
                      key={song.id}
                      song={song}
                      selectedSongId={selectedSongId}
                      onSelectSong={(songId) => onSelectSong(songId, null)}
                      onEditSong={(songId) => onEditSong(songId, null)}
                      onDeleteSong={onDeleteSong}
                    />
                  ))}
                </ul>
              </CollapsiblePanel>
            </Collapsible>
          )}

          {collections.map((collection) => {
            const collectionSongs = songs.filter((song) => {
              if (!song.collectionIds.includes(collection.id)) {
                return false;
              }
              return songMatches(song, normalized, collections);
            });

            if (normalized && collectionSongs.length === 0) {
              return null;
            }

            return (
              <Collapsible key={collection.id} defaultOpen>
                <CollapsibleTrigger
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sidebar-accent",
                    activeCollectionId === collection.id &&
                      "bg-sidebar-accent/60",
                  )}
                  onClick={() => onSelectCollection(collection.id)}
                >
                  <CaretDownIcon className="size-3.5 opacity-70" />
                  <FolderIcon className="size-4 opacity-80" />
                  <span className="truncate font-medium">
                    {collection.name}
                  </span>
                </CollapsibleTrigger>
                <CollapsiblePanel>
                  <ul className="mb-1 ml-4 flex flex-col gap-0.5">
                    {collectionSongs.map((song) => (
                      <SongRow
                        key={`${collection.id}-${song.id}`}
                        song={song}
                        selectedSongId={selectedSongId}
                        onSelectSong={(songId) =>
                          onSelectSong(songId, collection.id)
                        }
                        onEditSong={(songId) =>
                          onEditSong(songId, collection.id)
                        }
                        onDeleteSong={onDeleteSong}
                      />
                    ))}
                  </ul>
                </CollapsiblePanel>
              </Collapsible>
            );
          })}
        </div>
      </ScrollArea>
    </aside>
  );
}
