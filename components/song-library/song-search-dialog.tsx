"use client";

import {
  Command,
  CommandCollection,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPanel,
} from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import type { Collection, Song } from "@/lib/library/types";

function isSong(value: unknown): value is Song {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    typeof (value as Song).id === "string" &&
    typeof (value as Song).title === "string" &&
    Array.isArray((value as Song).collectionIds)
  );
}

function songSearchText(song: Song, collections: Collection[]): string {
  const songbookNames = collections
    .filter((collection) => song.collectionIds.includes(collection.id))
    .map((collection) => collection.name);
  return [song.title, song.artist, ...songbookNames].join(" ");
}

export function SongSearchDialog({
  open,
  songs,
  collections,
  onOpenChange,
  onSelectSong,
}: {
  open: boolean;
  songs: Song[];
  collections: Collection[];
  onOpenChange: (open: boolean) => void;
  onSelectSong: (songId: string) => void;
}) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandDialogPopup aria-label="Search Songs">
        <DialogTitle className="sr-only">Search Songs</DialogTitle>
        <Command
          items={songs}
          itemToStringValue={(item: unknown) =>
            isSong(item) ? songSearchText(item, collections) : ""
          }
          filter={(item: unknown, query: string) => {
            if (!isSong(item)) {
              return false;
            }
            const needle = query.trim().toLowerCase();
            if (!needle) {
              return true;
            }
            return songSearchText(item, collections)
              .toLowerCase()
              .includes(needle);
          }}
        >
          <CommandInput
            placeholder="Search songs and songbooks"
            aria-label="Search Songs"
          />
          <CommandPanel>
            <CommandEmpty>No songs found.</CommandEmpty>
            <CommandList>
              <CommandCollection>
                {(item: unknown) => {
                  if (!isSong(item)) {
                    return null;
                  }
                  const song = item;
                  const artist = song.artist.trim();
                  return (
                    <CommandItem
                      key={song.id}
                      value={song}
                      onClick={() => onSelectSong(song.id)}
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{song.title}</span>
                        {artist ? (
                          <span className="text-muted-foreground truncate text-xs">
                            {artist}
                          </span>
                        ) : null}
                      </span>
                    </CommandItem>
                  );
                }}
              </CommandCollection>
            </CommandList>
          </CommandPanel>
        </Command>
      </CommandDialogPopup>
    </CommandDialog>
  );
}
