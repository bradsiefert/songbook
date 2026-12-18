"use client"

import { useMemo, useRef, useState, useSyncExternalStore } from "react"
import { ChartDocument } from "@/components/song-library/chart-document"
import { ChartToolbar } from "@/components/song-library/chart-toolbar"
import { LibrarySidebar } from "@/components/song-library/library-sidebar"
import { SongEditor } from "@/components/song-library/song-editor"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from "@/components/ui/menu"
import type { AccidentalPreference } from "@/lib/chords/keys"
import {
  commitSongEdits,
  createCollection,
  createEmptySong,
  replaceSong,
  resetTranspose,
  respellSong,
  transposeByStep,
  transposeToKey,
} from "@/lib/library/ops"
import { createSeedLibrary } from "@/lib/library/seed"
import {
  getLibraryServerSnapshot,
  getLibrarySnapshot,
  setLibraryState,
  subscribeLibrary,
} from "@/lib/library/store"
import { exportLibraryJson, importLibraryJson } from "@/lib/library/storage"
import type { Song } from "@/lib/library/types"
import {
  downloadPdf,
  exportSongPdf,
  loadBrowserChartFonts,
} from "@/lib/pdf/export-chart"

export function SongLibraryApp() {
  const library = useSyncExternalStore(
    subscribeLibrary,
    getLibrarySnapshot,
    getLibraryServerSnapshot,
  )
  const [query, setQuery] = useState("")
  const [editing, setEditing] = useState(false)
  const [preference, setPreference] = useState<AccidentalPreference>("auto")
  const [zoom, setZoom] = useState(1)
  const [exporting, setExporting] = useState(false)
  const [folderOpen, setFolderOpen] = useState(false)
  const [folderName, setFolderName] = useState("")
  const [resetOpen, setResetOpen] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)

  const selectedSong = useMemo(
    () => library.songs.find((song) => song.id === library.selectedSongId) ?? null,
    [library],
  )

  const updateSong = (song: Song) => {
    setLibraryState((current) => replaceSong(current, song))
  }

  const handleEditChange = (song: Song) => {
    if (!selectedSong) {
      return
    }
    updateSong(commitSongEdits(selectedSong, song))
  }

  const handleExportPdf = async () => {
    if (!selectedSong) {
      return
    }
    setExporting(true)
    try {
      const fonts = await loadBrowserChartFonts()
      const bytes = await exportSongPdf(selectedSong, fonts)
      const safeName = selectedSong.title.replace(/[^\w.-]+/g, "-") || "chord-chart"
      downloadPdf(bytes, `${safeName}.pdf`)
    } finally {
      setExporting(false)
    }
  }

  const handleExportJson = () => {
    const blob = new Blob([exportLibraryJson(library)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = "brad-os-song-library.json"
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex h-svh overflow-hidden bg-background">
      <LibrarySidebar
        collections={library.collections}
        songs={library.songs}
        selectedSongId={library.selectedSongId}
        query={query}
        onQueryChange={setQuery}
        onSelectSong={(songId) => {
          setLibraryState((current) => ({ ...current, selectedSongId: songId }))
          setEditing(false)
        }}
        onNewSong={() => {
          const collectionId =
            selectedSong?.collectionId ?? library.collections[0]?.id
          if (!collectionId) {
            return
          }
          const song = createEmptySong(collectionId)
          setLibraryState((current) => ({
            ...current,
            songs: [...current.songs, song],
            selectedSongId: song.id,
          }))
          setEditing(true)
        }}
        onNewFolder={() => {
          setFolderName("")
          setFolderOpen(true)
        }}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <div>
            <div className="text-sm font-medium">Chord Chart</div>
            <div className="text-muted-foreground text-xs">
              {selectedSong
                ? `${selectedSong.title} · ${selectedSong.artist}`
                : "Select a song from the library."}
            </div>
          </div>
          <Menu>
            <MenuTrigger render={<Button size="sm" variant="outline" />}>
              Library
            </MenuTrigger>
            <MenuPopup>
              <MenuItem onClick={handleExportJson}>Export JSON</MenuItem>
              <MenuItem onClick={() => importRef.current?.click()}>
                Import JSON
              </MenuItem>
              <MenuItem onClick={() => setResetOpen(true)}>
                Reset to Defaults
              </MenuItem>
            </MenuPopup>
          </Menu>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              if (!file) {
                return
              }
              try {
                const imported = importLibraryJson(await file.text())
                setLibraryState(imported)
              } catch (error) {
                window.alert(
                  error instanceof Error
                    ? error.message
                    : "Could not import that library file.",
                )
              }
              event.target.value = ""
            }}
          />
        </div>

        {selectedSong ? (
          <>
            <ChartToolbar
              song={selectedSong}
              editing={editing}
              preference={preference}
              zoom={zoom}
              exporting={exporting}
              onToggleEdit={() => setEditing((value) => !value)}
              onTransposeStep={(step) =>
                updateSong(transposeByStep(selectedSong, step, preference))
              }
              onTransposeToKey={(key) =>
                updateSong(transposeToKey(selectedSong, key, preference))
              }
              onPreferenceChange={(next) => {
                setPreference(next)
                updateSong(respellSong(selectedSong, next))
              }}
              onResetKey={() => updateSong(resetTranspose(selectedSong))}
              onZoomChange={setZoom}
              onExportPdf={() => {
                void handleExportPdf()
              }}
            />
            <div className="min-h-0 flex-1 overflow-auto bg-muted/40">
              {editing ? (
                <div className="grid min-h-full xl:grid-cols-[minmax(20rem,28rem)_1fr]">
                  <div className="border-r bg-background">
                    <SongEditor
                      song={selectedSong}
                      collections={library.collections}
                      onChange={handleEditChange}
                    />
                  </div>
                  <ChartDocument song={selectedSong} zoom={zoom} />
                </div>
              ) : (
                <ChartDocument song={selectedSong} zoom={zoom} />
              )}
            </div>
          </>
        ) : (
          <div className="text-muted-foreground flex flex-1 items-center justify-center text-sm">
            Select a song to view its chord chart.
          </div>
        )}
      </main>

      <Dialog open={folderOpen} onOpenChange={setFolderOpen}>
        <DialogPopup>
          <DialogHeader>
            <DialogTitle>New Folder</DialogTitle>
            <DialogDescription>
              Add a collection for a set of chord charts.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <Field>
              <FieldLabel>Folder Name</FieldLabel>
              <Input
                value={folderName}
                onChange={(event) => setFolderName(event.target.value)}
                placeholder="Family Singalong"
              />
            </Field>
          </DialogPanel>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFolderOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const name = folderName.trim()
                if (!name) {
                  return
                }
                const collection = createCollection(name)
                setLibraryState((current) => ({
                  ...current,
                  collections: [...current.collections, collection],
                }))
                setFolderOpen(false)
              }}
            >
              Create Folder
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Library</AlertDialogTitle>
            <AlertDialogDescription>
              This restores the starter songs and removes local edits.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              Cancel
            </AlertDialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                setLibraryState(createSeedLibrary())
                setResetOpen(false)
                setEditing(false)
              }}
            >
              Reset to Defaults
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  )
}
