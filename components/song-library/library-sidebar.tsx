"use client"

import { CaretDownIcon, FolderIcon, MusicNoteIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Collection, Song } from "@/lib/library/types"
import { cn } from "@/lib/utils"

export function LibrarySidebar({
  collections,
  songs,
  selectedSongId,
  query,
  onQueryChange,
  onSelectSong,
  onNewSong,
  onNewFolder,
}: {
  collections: Collection[]
  songs: Song[]
  selectedSongId: string | null
  query: string
  onQueryChange: (value: string) => void
  onSelectSong: (songId: string) => void
  onNewSong: () => void
  onNewFolder: () => void
}) {
  const normalized = query.trim().toLowerCase()

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="flex flex-col gap-2 p-3">
        <div className="px-1 text-sm font-medium">Song Library</div>
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search songs and folders"
          aria-label="Search Songs"
        />
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="flex-1" onClick={onNewSong}>
            + New Song
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={onNewFolder}
          >
            + New Folder
          </Button>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1 px-2 pb-4">
          {collections.map((collection) => {
            const collectionSongs = songs.filter((song) => {
              if (song.collectionId !== collection.id) {
                return false
              }
              if (!normalized) {
                return true
              }
              return (
                song.title.toLowerCase().includes(normalized) ||
                song.artist.toLowerCase().includes(normalized) ||
                collection.name.toLowerCase().includes(normalized)
              )
            })

            if (normalized && collectionSongs.length === 0) {
              return null
            }

            return (
              <Collapsible key={collection.id} defaultOpen>
                <CollapsibleTrigger className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sidebar-accent">
                  <CaretDownIcon className="size-3.5 opacity-70" />
                  <FolderIcon className="size-4 opacity-80" />
                  <span className="truncate font-medium">{collection.name}</span>
                </CollapsibleTrigger>
                <CollapsiblePanel>
                  <ul className="mb-1 ml-4 flex flex-col gap-0.5">
                    {collectionSongs.map((song) => (
                      <li key={song.id}>
                        <button
                          type="button"
                          onClick={() => onSelectSong(song.id)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sidebar-accent",
                            selectedSongId === song.id &&
                              "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                          )}
                        >
                          <MusicNoteIcon className="size-3.5 opacity-70" />
                          <span className="truncate">{song.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </CollapsiblePanel>
              </Collapsible>
            )
          })}
        </div>
      </ScrollArea>
    </aside>
  )
}
