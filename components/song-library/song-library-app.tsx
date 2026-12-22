"use client";

import { BookPlus, Trash } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { ChartDocument } from "@/components/song-library/chart-document";
import { ChartToolbar } from "@/components/song-library/chart-toolbar";
import { ImportChartDialog } from "@/components/song-library/import-chart-dialog";
import { LibrarySidebar } from "@/components/song-library/library-sidebar";
import { Sheet, SheetPopup, SheetTitle } from "@/components/ui/sheet";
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
import { createId } from "@/lib/library/ids";
import {
  cloneSong,
  collectionIdsForNewSong,
  commitOriginalKey,
  commitSongEdits,
  createCollection,
  createEmptySong,
  removeCollection,
  removeSong,
  renameCollection,
  reorderSongbooks,
  replaceSong,
  resetTranspose,
  respellSong,
  toggleFavorite,
  transposeByStep,
  transposeToKey,
} from "@/lib/library/ops";
import {
  getLibraryServerSnapshot,
  getLibrarySnapshot,
  setLibraryState,
  subscribeLibrary,
} from "@/lib/library/store";
import { exportLibraryJson } from "@/lib/library/storage";
import { shouldIgnoreShortcut } from "@/lib/keyboard/guards";
import { requestSearchFocus } from "@/lib/keyboard/search-focus";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
import {
  librarySongsMatchingQuery,
  songsInEditorView,
  stepSongId,
} from "@/lib/library/visible-songs";
import { clampCapo } from "@/lib/library/song-defaults";
import type {
  AccidentalPreference,
  Collection,
  Song,
} from "@/lib/library/types";
import { useNarrowViewport } from "@/lib/use-narrow-viewport";
import {
  hasPublishableChanges,
  songForPublish,
} from "@/lib/published/song-publish";
import { unpublishedSongs } from "@/lib/published/unpublished-songs";

export function SongLibraryApp() {
  const library = useSyncExternalStore(
    subscribeLibrary,
    getLibrarySnapshot,
    getLibraryServerSnapshot,
  );
  const [editing, setEditing] = useState(false);
  const [preference, setPreference] = useState<AccidentalPreference>("auto");
  const [editSnapshot, setEditSnapshot] = useState<Song | null>(null);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    null,
  );
  const [zoom, setZoom] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishingToSite, setPublishingToSite] = useState(false);
  const [publishedIds, setPublishedIds] = useState<string[]>([]);
  const [publishedSongs, setPublishedSongs] = useState<Record<string, Song>>(
    {},
  );
  const [publishedReady, setPublishedReady] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [publishResult, setPublishResult] = useState<{
    status: "success" | "error";
    title: string;
    message: string;
  } | null>(null);
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);
  const [collectionToRename, setCollectionToRename] = useState<string | null>(
    null,
  );
  const [renameName, setRenameName] = useState("");
  const [collectionToDelete, setCollectionToDelete] = useState<string | null>(
    null,
  );
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const narrowViewport = useNarrowViewport();

  const selectedSong = useMemo(
    () =>
      library.songs.find((song) => song.id === library.selectedSongId) ?? null,
    [library],
  );
  const hasUnpublishedChanges = Boolean(
    selectedSong &&
    publishedReady &&
    hasPublishableChanges(selectedSong, publishedSongs[selectedSong.id]),
  );
  const canPublishChart = Boolean(
    selectedSong && (!publishedReady || hasUnpublishedChanges),
  );
  const visibleSongs = useMemo(() => {
    const matchingSongs = librarySongsMatchingQuery(
      library.songs,
      query,
      library.collections,
      publishedSongs,
      publishedReady,
    );
    return songsInEditorView(
      matchingSongs,
      activeCollectionId,
      publishedSongs,
      publishedReady,
    );
  }, [
    activeCollectionId,
    library.collections,
    library.songs,
    publishedReady,
    publishedSongs,
    query,
  ]);

  const beginEditing = (song: Song) => {
    setEditSnapshot(cloneSong(song));
    setEditing(true);
  };

  const finishEditing = () => {
    setEditing(false);
    setEditSnapshot(null);
  };

  const syncPublishedTitle = useCallback(
    async (song: Song) => {
      if (!publishedIds.includes(song.id) || !song.title.trim()) {
        return;
      }
      const response = await fetch(`/api/published/${song.id}/title`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: song.title }),
      });
      if (!response.ok) {
        return;
      }
      setPublishedSongs((current) => {
        const published = current[song.id];
        if (!published) {
          return current;
        }
        return {
          ...current,
          [song.id]: { ...published, title: song.title },
        };
      });
    },
    [publishedIds],
  );

  const syncPublishedCollections = useCallback(
    async (collections: Collection[]) => {
      await fetch("/api/published/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collections }),
      });
    },
    [],
  );

  const cancelEditing = useCallback(() => {
    if (editSnapshot) {
      setLibraryState((current) => replaceSong(current, editSnapshot));
      void syncPublishedTitle(editSnapshot);
    }
    setEditing(false);
    setEditSnapshot(null);
  }, [editSnapshot, syncPublishedTitle]);

  const closeLibrary = () => {
    setLibraryOpen(false);
  };

  const selectSong = useCallback(
    (songId: string, collectionId: string | null) => {
      setActiveCollectionId(collectionId);
      setLibraryState((current) => ({
        ...current,
        selectedSongId: songId,
      }));
      setEditing(false);
      setEditSnapshot(null);
      setLibraryOpen(false);
    },
    [],
  );

  const updateSong = (song: Song) => {
    setLibraryState((current) => replaceSong(current, song));
  };

  useEffect(() => {
    void fetch("/api/published")
      .then(async (response) => {
        if (!response.ok) {
          return;
        }
        const payload: unknown = await response.json();
        if (
          payload &&
          typeof payload === "object" &&
          "songs" in payload &&
          Array.isArray(payload.songs)
        ) {
          const songs = payload.songs.filter(
            (song): song is Song =>
              Boolean(song) &&
              typeof song === "object" &&
              "id" in song &&
              typeof song.id === "string",
          );
          setPublishedIds(songs.map((song) => song.id));
          setPublishedSongs(
            Object.fromEntries(songs.map((song) => [song.id, song])),
          );
          setPublishedReady(true);
        }
      })
      .catch(() => {
        setPublishedIds([]);
        setPublishedSongs({});
      });
  }, []);

  useEffect(() => {
    if (!editing) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      if (
        folderOpen ||
        importOpen ||
        songToDelete !== null ||
        collectionToRename !== null ||
        collectionToDelete !== null ||
        publishDialogOpen
      ) {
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
    songToDelete,
    collectionToRename,
    collectionToDelete,
    publishDialogOpen,
    cancelEditing,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreShortcut(event)) {
        return;
      }

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

      if (key === "e") {
        if (!selectedSong || editing) {
          return;
        }
        event.preventDefault();
        beginEditing(selectedSong);
        return;
      }

      if (key === "/") {
        event.preventDefault();
        if (narrowViewport) {
          setLibraryOpen(true);
        }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => requestSearchFocus());
        });
        return;
      }

      if (key === "[" || key === "]") {
        const nextId = stepSongId(
          visibleSongs,
          library.selectedSongId,
          key === "]" ? 1 : -1,
        );
        if (!nextId || nextId === library.selectedSongId) {
          return;
        }
        event.preventDefault();
        selectSong(nextId, activeCollectionId);
        return;
      }

      if (!selectedSong) {
        return;
      }

      if (key === "-" || key === "=" || key === "+") {
        event.preventDefault();
        const next = transposeByStep(
          selectedSong,
          key === "-" ? -1 : 1,
          preference,
        );
        updateSong(next);
        return;
      }

      if (key === "r") {
        event.preventDefault();
        const next = resetTranspose(selectedSong, preference);
        updateSong(next);
        return;
      }

      if (key === "f") {
        event.preventDefault();
        updateSong(toggleFavorite(selectedSong));
        return;
      }

      if (key === "n") {
        event.preventDefault();
        const song = createEmptySong(
          collectionIdsForNewSong(activeCollectionId),
        );
        setLibraryState((current) => ({
          ...current,
          songs: [...current.songs, song],
          selectedSongId: song.id,
        }));
        beginEditing(song);
        closeLibrary();
        return;
      }

      if (key === "i") {
        event.preventDefault();
        closeLibrary();
        setImportOpen(true);
        return;
      }

      if (key === "0") {
        event.preventDefault();
        setZoom(1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeCollectionId,
    editing,
    library.selectedSongId,
    narrowViewport,
    preference,
    selectedSong,
    selectSong,
    visibleSongs,
  ]);

  const handleEditChange = (song: Song) => {
    if (!selectedSong) {
      return;
    }
    const next = commitSongEdits(selectedSong, song, preference);
    updateSong(next);
    if (next.title !== selectedSong.title) {
      void syncPublishedTitle(next);
    }
  };

  const handlePublishSong = async () => {
    if (!selectedSong) {
      return;
    }

    setPublishing(true);
    try {
      const response = await fetch("/api/published/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          song: selectedSong,
          collections: library.collections,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Could not publish that song.";
        setPublishResult({
          status: "error",
          title: "Publish Failed",
          message,
        });
        setPublishDialogOpen(true);
        return;
      }

      const published = songForPublish(selectedSong);
      setPublishedIds((current) =>
        current.includes(selectedSong.id)
          ? current
          : [...current, selectedSong.id],
      );
      setPublishedSongs((current) => ({
        ...current,
        [selectedSong.id]: published,
      }));
      setPublishResult({
        status: "success",
        title: "Song Published",
        message: `${selectedSong.title} is saved to the project song files.`,
      });
      setPublishDialogOpen(true);
    } catch {
      setPublishResult({
        status: "error",
        title: "Publish Failed",
        message:
          "Could not publish that song. Check the connection and try again.",
      });
      setPublishDialogOpen(true);
    } finally {
      setPublishing(false);
    }
  };

  const handlePublishAll = async () => {
    const songsToPublish = unpublishedSongs(library.songs, publishedSongs);
    if (songsToPublish.length === 0) {
      return;
    }

    setPublishing(true);
    try {
      const response = await fetch("/api/published/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          songs: songsToPublish,
          collections: library.collections,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Could not publish those songs.";
        setPublishResult({
          status: "error",
          title: "Publish Failed",
          message,
        });
        setPublishDialogOpen(true);
        return;
      }

      setPublishedIds((current) => [
        ...new Set([...current, ...songsToPublish.map((song) => song.id)]),
      ]);
      setPublishedSongs((current) => ({
        ...current,
        ...Object.fromEntries(
          songsToPublish.map((song) => [song.id, songForPublish(song)]),
        ),
      }));
      setPublishResult({
        status: "success",
        title: "Songs Published",
        message:
          songsToPublish.length === 1
            ? `${songsToPublish[0]?.title ?? "1 song"} is saved to the project song files.`
            : `${songsToPublish.length} songs are saved to the project song files.`,
      });
      setPublishDialogOpen(true);
    } catch {
      setPublishResult({
        status: "error",
        title: "Publish Failed",
        message:
          "Could not publish those songs. Check the connection and try again.",
      });
      setPublishDialogOpen(true);
    } finally {
      setPublishing(false);
    }
  };

  const handlePublishToSite = async () => {
    setPublishingToSite(true);
    try {
      const response = await fetch("/api/published/site", { method: "POST" });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Could not publish to the site.";
        setPublishResult({
          status: "error",
          title: "Publish Failed",
          message,
        });
        setPublishDialogOpen(true);
        return;
      }

      const committed =
        payload &&
        typeof payload === "object" &&
        "committed" in payload &&
        payload.committed === true;
      setPublishResult({
        status: "success",
        title: "Published to Site",
        message: committed
          ? "Song files were committed and pushed. Netlify will rebuild the public songbook."
          : "Song files were pushed. Netlify will rebuild the public songbook.",
      });
      setPublishDialogOpen(true);
    } catch {
      setPublishResult({
        status: "error",
        title: "Publish Failed",
        message:
          "Could not publish to the site. Check git and the network, then try again.",
      });
      setPublishDialogOpen(true);
    } finally {
      setPublishingToSite(false);
    }
  };

  const handleExportPdf = async () => {
    if (!selectedSong) {
      return;
    }
    setExporting(true);
    try {
      const { downloadPdf, exportSongPdf, loadBrowserChartFonts } =
        await import("@/lib/pdf/export-chart");
      const fonts = await loadBrowserChartFonts();
      const bytes = await exportSongPdf(
        { ...selectedSong, cowboyChords: false },
        fonts,
        preference,
      );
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
    publishedSongs,
    publishedReady,
    selectedSongId: library.selectedSongId,
    activeCollectionId,
    query,
    onQueryChange: setQuery,
    onSelectSong: selectSong,
    onSelectAllSongs: () => setActiveCollectionId(null),
    onSelectCollection: setActiveCollectionId,
    onImportChart: () => {
      closeLibrary();
      setImportOpen(true);
    },
    onNewSong: () => {
      const song = createEmptySong(collectionIdsForNewSong(activeCollectionId));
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
      setSongToDelete(library.songs.find((song) => song.id === songId) ?? null);
    },
    onToggleFavorite: (songId: string) => {
      const song = library.songs.find((item) => item.id === songId);
      if (!song) {
        return;
      }
      updateSong(toggleFavorite(song));
    },
    onToggleSongbook: (
      songId: string,
      collectionId: string,
      included: boolean,
    ) => {
      const song = library.songs.find((item) => item.id === songId);
      if (!song) {
        return;
      }
      const collectionIds = included
        ? [...new Set([...song.collectionIds, collectionId])]
        : song.collectionIds.filter((id) => id !== collectionId);
      updateSong({ ...song, collectionIds });
    },
    onReorderSongbooks: (orderedSongbookIds: string[]) => {
      const next = reorderSongbooks(getLibrarySnapshot(), orderedSongbookIds);
      setLibraryState(next);
      void syncPublishedCollections(next.collections);
    },
    onPublishAll: () => {
      void handlePublishAll();
    },
    onPublishToSite: () => {
      void handlePublishToSite();
    },
    publishing: publishing || publishingToSite,
    onRenameCollection: (collectionId: string) => {
      const collection = library.collections.find(
        (item) => item.id === collectionId,
      );
      if (!collection) {
        return;
      }
      setRenameName(collection.name);
      setCollectionToRename(collection.id);
    },
    onDeleteCollection: (collectionId: string) => {
      setCollectionToDelete(collectionId);
    },
  };

  const renamingCollection =
    library.collections.find(
      (collection) => collection.id === collectionToRename,
    ) ?? null;
  const deletingCollection =
    library.collections.find(
      (collection) => collection.id === collectionToDelete,
    ) ?? null;

  return (
    <div className="library-app-shell flex h-dvh overflow-hidden bg-background">
      {narrowViewport ? null : <LibrarySidebar {...sidebarProps} />}

      <Sheet open={narrowViewport && libraryOpen} onOpenChange={setLibraryOpen}>
        <SheetPopup
          side="left"
          className="library-sheet w-[min(18rem,calc(100%-3rem))] max-w-none bg-sidebar p-0 text-sidebar-foreground"
          showCloseButton
        >
          <SheetTitle className="sr-only">Library</SheetTitle>
          <LibrarySidebar
            {...sidebarProps}
            className="h-full w-full border-r-0"
          />
        </SheetPopup>
      </Sheet>

      <main className="library-chart-pane flex min-h-0 min-w-0 flex-1 flex-col">
        <ChartToolbar
          song={selectedSong}
          collections={library.collections}
          editing={editing}
          preference={preference}
          zoom={zoom}
          exporting={exporting}
          publishing={publishing}
          onOpenLibrary={() => setLibraryOpen(true)}
          onToggleEdit={() => {
            if (editing) {
              if (selectedSong) {
                void syncPublishedTitle(selectedSong);
              }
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
            const next = transposeByStep(selectedSong, step, preference);
            updateSong(next);
          }}
          onTransposeToKey={(key) => {
            if (!selectedSong) {
              return;
            }
            const next = transposeToKey(selectedSong, key, preference);
            updateSong(next);
          }}
          onPreferenceChange={(nextPreference) => {
            if (!selectedSong) {
              return;
            }
            setPreference(nextPreference);
            updateSong(respellSong(selectedSong, nextPreference));
          }}
          onResetKey={() => {
            if (!selectedSong) {
              return;
            }
            const next = resetTranspose(selectedSong, preference);
            updateSong(next);
          }}
          onSaveOriginalKey={() => {
            if (!selectedSong) {
              return;
            }
            updateSong(commitOriginalKey(selectedSong));
          }}
          onCapoChange={(capo) => {
            if (!selectedSong) {
              return;
            }
            updateSong({ ...selectedSong, capo: clampCapo(capo) });
          }}
          onZoomChange={setZoom}
          onExportPdf={() => {
            void handleExportPdf();
          }}
          onExportJson={handleExportJson}
          canPublishChart={canPublishChart}
          hasUnpublishedChanges={hasUnpublishedChanges}
          onPublishSong={() => {
            void handlePublishSong();
          }}
        />

        {selectedSong ? (
          <div className="min-h-0 flex-1 overflow-auto bg-muted/40">
            <ChartDocument
              song={selectedSong}
              zoom={zoom}
              editing={editing}
              preference={preference}
              cowboyChords={false}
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
        collectionIds={collectionIdsForNewSong(activeCollectionId)}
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

      <Dialog
        open={collectionToRename !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCollectionToRename(null);
          }
        }}
      >
        <DialogPopup>
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();
              if (!collectionToRename) {
                return;
              }
              const name = renameName.trim();
              if (!name) {
                return;
              }
              const next = renameCollection(
                getLibrarySnapshot(),
                collectionToRename,
                name,
              );
              setLibraryState(next);
              void syncPublishedCollections(next.collections);
              setCollectionToRename(null);
            }}
          >
            <DialogHeader>
              <DialogTitle>
                {renamingCollection?.id === FAVORITES_COLLECTION_ID
                  ? "Rename Favorites"
                  : "Rename Songbook"}
              </DialogTitle>
              <DialogDescription>
                {renamingCollection?.id === FAVORITES_COLLECTION_ID
                  ? "Change the name of Favorites."
                  : "Change the name of this songbook."}
              </DialogDescription>
            </DialogHeader>
            <DialogPanel>
              <Field>
                <FieldLabel>
                  {renamingCollection?.id === FAVORITES_COLLECTION_ID
                    ? "Favorites Name"
                    : "Songbook Name"}
                </FieldLabel>
                <Input
                  value={renameName}
                  onChange={(event) => setRenameName(event.target.value)}
                  placeholder={renamingCollection?.name ?? "Songbook Name"}
                />
              </Field>
            </DialogPanel>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCollectionToRename(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Name</Button>
            </DialogFooter>
          </form>
        </DialogPopup>
      </Dialog>

      <AlertDialog
        open={collectionToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCollectionToDelete(null);
          }
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Songbook</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingCollection
                ? `“${deletingCollection.name}” will be removed. Songs in it stay in your library.`
                : "This songbook will be removed. Songs in it stay in your library."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              Cancel
            </AlertDialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                if (!collectionToDelete) {
                  return;
                }
                setLibraryState((current) =>
                  removeCollection(current, collectionToDelete),
                );
                if (activeCollectionId === collectionToDelete) {
                  setActiveCollectionId(null);
                }
                setCollectionToDelete(null);
              }}
            >
              <Trash />
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>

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

      <AlertDialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <AlertDialogPopup className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {publishResult?.title ?? "Publish Failed"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {publishResult?.message ?? "Could not publish that song."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button />}>Close</AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  );
}
