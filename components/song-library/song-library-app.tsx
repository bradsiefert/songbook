"use client";

import { BookPlus, RotateCcw, Trash } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ChartDocument } from "@/components/song-library/chart-document";
import { ChartToolbar } from "@/components/song-library/chart-toolbar";
import { ImportChartDialog } from "@/components/song-library/import-chart-dialog";
import { LibrarySidebar } from "@/components/song-library/library-sidebar";
import {
  Sheet,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BUNDLED_SONGS } from "@/content/songs";
import { mergeBundledSongs } from "@/lib/library/bundled";
import { createId } from "@/lib/library/ids";
import {
  cloneSong,
  commitSongEdits,
  createCollection,
  createEmptySong,
  removeSong,
  replaceSong,
  resetTranspose,
  toggleFavorite,
  transposeByStep,
  transposeToKey,
} from "@/lib/library/ops";
import { createSeedLibrary } from "@/lib/library/seed";
import {
  getLibraryServerSnapshot,
  getLibrarySnapshot,
  setLibraryState,
  subscribeLibrary,
} from "@/lib/library/store";
import { exportLibraryJson, importLibraryJson } from "@/lib/library/storage";
import type { Song } from "@/lib/library/types";
import { useNarrowViewport } from "@/lib/use-narrow-viewport";
import {
  downloadPdf,
  exportSongPdf,
  loadBrowserChartFonts,
} from "@/lib/pdf/export-chart";

export function SongLibraryApp() {
  const library = useSyncExternalStore(
    subscribeLibrary,
    getLibrarySnapshot,
    getLibraryServerSnapshot,
  );
  const [editing, setEditing] = useState(false);
  const [editSnapshot, setEditSnapshot] = useState<Song | null>(null);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    null,
  );
  const [zoom, setZoom] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const narrowViewport = useNarrowViewport();

  const selectedSong = useMemo(
    () =>
      library.songs.find((song) => song.id === library.selectedSongId) ?? null,
    [library],
  );

  const beginEditing = (song: Song) => {
    setEditSnapshot(cloneSong(song));
    setEditing(true);
  };

  const finishEditing = () => {
    setEditing(false);
    setEditSnapshot(null);
  };

  const cancelEditing = useCallback(() => {
    if (editSnapshot) {
      setLibraryState((current) => replaceSong(current, editSnapshot));
    }
    setEditing(false);
    setEditSnapshot(null);
  }, [editSnapshot]);

  const closeLibrary = () => {
    setLibraryOpen(false);
  };

  const selectSong = (songId: string, collectionId: string | null) => {
    setActiveCollectionId(collectionId);
    setLibraryState((current) => ({
      ...current,
      selectedSongId: songId,
    }));
    finishEditing();
    closeLibrary();
  };

  const updateSong = (song: Song) => {
    setLibraryState((current) => replaceSong(current, song));
  };

  useEffect(() => {
    if (!editing) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      if (folderOpen || resetOpen || importOpen || songToDelete !== null) {
        return;
      }
      if (document.querySelector("[data-slot='alert-dialog-popup']")) {
        return;
      }
      event.preventDefault();
      cancelEditing();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    editing,
    editSnapshot,
    folderOpen,
    importOpen,
    resetOpen,
    songToDelete,
    cancelEditing,
  ]);

  const handleEditChange = (song: Song) => {
    if (!selectedSong) {
      return;
    }
    updateSong(commitSongEdits(selectedSong, song));
  };

  const handleExportPdf = async () => {
    if (!selectedSong) {
      return;
    }
    setExporting(true);
    try {
      const fonts = await loadBrowserChartFonts();
      const bytes = await exportSongPdf(selectedSong, fonts);
      const safeName =
        selectedSong.title.replace(/[^\w.-]+/g, "-") || "chord-chart";
      downloadPdf(bytes, `${safeName}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([exportLibraryJson(library)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "songbook.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const sidebarProps = {
    collections: library.collections,
    songs: library.songs,
    selectedSongId: library.selectedSongId,
    activeCollectionId,
    onSelectSong: selectSong,
    onSelectAllSongs: () => setActiveCollectionId(null),
    onSelectCollection: setActiveCollectionId,
    onImportChart: () => {
      closeLibrary();
      setImportOpen(true);
    },
    onNewSong: () => {
      const song = createEmptySong(
        activeCollectionId ? [activeCollectionId] : [],
      );
      setLibraryState((current) => ({
        ...current,
        songs: [...current.songs, song],
        selectedSongId: song.id,
      }));
      beginEditing(song);
      closeLibrary();
    },
    onNewSongbook: () => {
      setFolderName("");
      setFolderOpen(true);
    },
    onEditSong: (songId: string, collectionId: string | null) => {
      setActiveCollectionId(collectionId);
      setLibraryState((current) => ({
        ...current,
        selectedSongId: songId,
      }));
      const song = library.songs.find((item) => item.id === songId);
      if (song) {
        beginEditing(song);
      }
      closeLibrary();
    },
    onDeleteSong: (songId: string) => {
      setSongToDelete(
        library.songs.find((song) => song.id === songId) ?? null,
      );
    },
    onToggleFavorite: (songId: string) => {
      const song = library.songs.find((item) => item.id === songId);
      if (!song) {
        return;
      }
      updateSong(toggleFavorite(song));
    },
  };

  return (
    <div className="library-app-shell flex h-dvh overflow-hidden bg-background">
      {narrowViewport ? null : <LibrarySidebar {...sidebarProps} />}

      <Sheet
        open={narrowViewport && libraryOpen}
        onOpenChange={setLibraryOpen}
      >
        <SheetPopup
          side="left"
          className="library-sheet w-[min(20rem,calc(100%-3rem))] max-w-none bg-sidebar p-0 text-sidebar-foreground"
          showCloseButton
        >
          <SheetTitle className="sr-only">Library</SheetTitle>
          <LibrarySidebar
            {...sidebarProps}
            className="h-full w-full border-r-0"
          />
        </SheetPopup>
      </Sheet>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <ChartToolbar
          song={selectedSong}
          collections={library.collections}
          editing={editing}
          zoom={zoom}
          exporting={exporting}
          importRef={importRef}
          onOpenLibrary={() => setLibraryOpen(true)}
          onToggleEdit={() => {
            if (editing) {
              finishEditing();
              return;
            }
            if (selectedSong) {
              beginEditing(selectedSong);
            }
          }}
          onCancelEdit={cancelEditing}
          onAddSection={() => {
            if (!selectedSong) {
              return;
            }
            handleEditChange({
              ...selectedSong,
              sections: [
                ...selectedSong.sections,
                {
                  id: createId("section"),
                  label: "[Verse]",
                  lines: [""],
                },
              ],
            });
          }}
          onToggleSongbook={(collectionId, included) => {
            if (!selectedSong) {
              return;
            }
            const collectionIds = included
              ? [...new Set([...selectedSong.collectionIds, collectionId])]
              : selectedSong.collectionIds.filter((id) => id !== collectionId);
            updateSong({ ...selectedSong, collectionIds });
          }}
          onTransposeStep={(step) => {
            if (!selectedSong) {
              return;
            }
            updateSong(transposeByStep(selectedSong, step, "auto"));
          }}
          onTransposeToKey={(key) => {
            if (!selectedSong) {
              return;
            }
            updateSong(transposeToKey(selectedSong, key, "auto"));
          }}
          onResetKey={() => {
            if (!selectedSong) {
              return;
            }
            updateSong(resetTranspose(selectedSong));
          }}
          onZoomChange={setZoom}
          onExportPdf={() => {
            void handleExportPdf();
          }}
          onExportJson={handleExportJson}
          onResetLibrary={() => setResetOpen(true)}
        />
        <input
          ref={importRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) {
              return;
            }
            try {
              const imported = importLibraryJson(await file.text());
              setLibraryState(mergeBundledSongs(imported, BUNDLED_SONGS));
            } catch (error) {
              window.alert(
                error instanceof Error
                  ? error.message
                  : "Could not import that library file.",
              );
            }
            event.target.value = "";
          }}
        />

        {selectedSong ? (
          <div className="min-h-0 flex-1 overflow-auto bg-muted/40">
            <ChartDocument
              song={selectedSong}
              zoom={zoom}
              editing={editing}
              onChange={handleEditChange}
            />
          </div>
        ) : (
          <div className="text-muted-foreground flex flex-1 items-center justify-center text-sm">
            Select a song to view its chord chart.
          </div>
        )}
      </main>

      <ImportChartDialog
        open={importOpen}
        songs={library.songs}
        collectionIds={activeCollectionId ? [activeCollectionId] : []}
        onOpenChange={setImportOpen}
        onAdd={(song) => {
          setLibraryState((current) => ({
            ...current,
            songs: [...current.songs, song],
            selectedSongId: song.id,
          }));
          setEditing(false);
        }}
        onReplace={(song) => {
          setLibraryState((current) => ({
            ...replaceSong(current, song),
            selectedSongId: song.id,
          }));
          setEditing(false);
        }}
      />

      <Dialog open={folderOpen} onOpenChange={setFolderOpen}>
        <DialogPopup>
          <DialogHeader>
            <DialogTitle>New Songbook</DialogTitle>
            <DialogDescription>
              Add a songbook for a set of chord charts.
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <Field>
              <FieldLabel>Songbook Name</FieldLabel>
              <Input
                value={folderName}
                onChange={(event) => setFolderName(event.target.value)}
                placeholder="Family Songbook"
              />
            </Field>
          </DialogPanel>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFolderOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const name = folderName.trim();
                if (!name) {
                  return;
                }
                const collection = createCollection(name);
                setLibraryState((current) => ({
                  ...current,
                  collections: [...current.collections, collection],
                }));
                setActiveCollectionId(collection.id);
                setFolderOpen(false);
              }}
            >
              <BookPlus />
              Create Songbook
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

      <AlertDialog
        open={songToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSongToDelete(null);
          }
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Song</AlertDialogTitle>
            <AlertDialogDescription>
              {songToDelete
                ? `“${songToDelete.title}” will be removed from your library.`
                : "This song will be removed from your library."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              Cancel
            </AlertDialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                if (!songToDelete) {
                  return;
                }
                const deletedId = songToDelete.id;
                setLibraryState((current) => removeSong(current, deletedId));
                if (library.selectedSongId === deletedId) {
                  setEditing(false);
                }
                setSongToDelete(null);
              }}
            >
              <Trash />
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>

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
                setLibraryState(
                  mergeBundledSongs(createSeedLibrary(), BUNDLED_SONGS),
                );
                setResetOpen(false);
                setEditing(false);
                setActiveCollectionId(null);
              }}
            >
              <RotateCcw />
              Reset to Defaults
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  );
}
