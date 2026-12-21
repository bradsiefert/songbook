"use client";

import { RotateCcw, Scan, ZoomIn, ZoomOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ChartDocument } from "@/components/song-library/chart-document";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { ThemeSelector } from "@/components/song-library/theme-selector";
import { Button } from "@/components/ui/button";
import { Group } from "@/components/ui/group";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  KEY_OPTIONS,
  parseKey,
  spellingForPreference,
  type AccidentalPreference,
} from "@/lib/chords/keys";
import { shouldIgnoreShortcut } from "@/lib/keyboard/guards";
import { markSearchFocusPending } from "@/lib/keyboard/search-focus";
import {
  cloneSong,
  respellSong,
  transposeByStep,
  transposeToKey,
} from "@/lib/library/ops";
import { stepSongId } from "@/lib/library/visible-songs";
import type { Song } from "@/lib/library/types";
import { orderedPublishedSongs } from "@/lib/published/order";
import {
  downloadPdf,
  exportSongPdf,
  loadBrowserChartFonts,
} from "@/lib/pdf/export-chart";

function isAccidentalPreference(value: string): value is AccidentalPreference {
  return value === "auto" || value === "sharp" || value === "flat";
}

function autoAccidentalLabel(key: string): string {
  return spellingForPreference("auto", key) === "flat" ? "Auto b" : "Auto #";
}

function songHref(songId: string, key: string | null, publishedKey: string) {
  if (!key || key === publishedKey) {
    return `/songs/${songId}`;
  }
  return `/songs/${songId}?key=${encodeURIComponent(key)}`;
}

function applyVisitorKey(
  publishedSong: Song,
  requestedKey: string | null,
  preference: AccidentalPreference,
): Song {
  if (!requestedKey || requestedKey === publishedSong.key) {
    return respellSong(publishedSong, preference);
  }
  if (!parseKey(requestedKey)) {
    return respellSong(publishedSong, preference);
  }
  return transposeToKey(publishedSong, requestedKey, preference);
}

function ZoomButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  );
}

export function PublicSongPage({
  publishedSong,
  catalogSongs,
  initialKey,
}: {
  publishedSong: Song;
  catalogSongs: Song[];
  initialKey: string | null;
}) {
  const router = useRouter();
  const [view, setView] = useState<"chart" | "lyrics">("chart");
  const [preference, setPreference] = useState<AccidentalPreference>("auto");
  const [song, setSong] = useState(() =>
    applyVisitorKey(publishedSong, initialKey, "auto"),
  );
  const [routeSongId, setRouteSongId] = useState(publishedSong.id);
  const [routeKey, setRouteKey] = useState(initialKey);
  const [zoom, setZoom] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  if (publishedSong.id !== routeSongId) {
    setRouteSongId(publishedSong.id);
    setRouteKey(initialKey);
    setPreference("auto");
    setView("chart");
    setZoom(1);
    setSong(applyVisitorKey(publishedSong, initialKey, "auto"));
  } else if (initialKey !== routeKey) {
    setRouteKey(initialKey);
    setSong(applyVisitorKey(publishedSong, initialKey, preference));
  }

  const keyItems = [
    ...KEY_OPTIONS.map((key) => ({ value: key, label: key })),
    ...((KEY_OPTIONS as readonly string[]).includes(song.key)
      ? []
      : [{ value: song.key, label: song.key }]),
  ];
  const accidentalItems = [
    { value: "auto", label: autoAccidentalLabel(song.key) },
    { value: "sharp", label: "#" },
    { value: "flat", label: "b" },
  ];

  const announce = (message: string) => {
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(message));
  };

  const commitSong = useCallback(
    (next: Song, nextPreference: AccidentalPreference = preference) => {
      setSong(next);
      setPreference(nextPreference);
      router.replace(songHref(publishedSong.id, next.key, publishedSong.key), {
        scroll: false,
      });
      announce(`Key ${next.key}`);
    },
    [preference, publishedSong.id, publishedSong.key, router],
  );

  const neighborSongs = useMemo(
    () =>
      orderedPublishedSongs({
        collections: [],
        songs: catalogSongs,
      }),
    [catalogSongs],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreShortcut(event)) {
        return;
      }

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

      if (key === "[" || key === "]") {
        const nextId = stepSongId(
          neighborSongs,
          publishedSong.id,
          key === "]" ? 1 : -1,
        );
        if (!nextId || nextId === publishedSong.id) {
          return;
        }
        event.preventDefault();
        router.push(`/songs/${nextId}`);
        return;
      }

      if (key === "-" || key === "=" || key === "+") {
        event.preventDefault();
        commitSong(transposeByStep(song, key === "-" ? -1 : 1, preference));
        return;
      }

      if (key === "r") {
        event.preventDefault();
        setPreference("auto");
        setSong(cloneSong(publishedSong));
        router.replace(`/songs/${publishedSong.id}`, { scroll: false });
        announce(`Key ${publishedSong.key}`);
        return;
      }

      if (key === "0") {
        event.preventDefault();
        setZoom(1);
        return;
      }

      if (key === "/") {
        event.preventDefault();
        markSearchFocusPending();
        router.push("/");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    commitSong,
    neighborSongs,
    preference,
    publishedSong,
    router,
    song,
  ]);

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const fonts = await loadBrowserChartFonts();
      const bytes = await exportSongPdf(song, fonts);
      const safeName = song.title.replace(/[^\w.-]+/g, "-") || "chord-chart";
      downloadPdf(bytes, `${safeName}.pdf`);
      announce("PDF downloaded");
    } catch {
      announce("PDF export failed");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="public-song-page flex min-h-dvh flex-col bg-muted/40">
      <a className="skip-link" href="#main-content">
        Skip to Main Content
      </a>
      <Tabs
        value={view}
        onValueChange={(value) => {
          if (value === "chart" || value === "lyrics") {
            setView(value);
            announce(value === "chart" ? "Chart view" : "Lyrics view");
          }
        }}
        className="flex min-h-dvh flex-col gap-0"
      >
        <header className="public-song-toolbar sticky top-0 z-10 border-b bg-background">
          <div className="public-song-toolbar-bar">
            <Link
              href="/"
              className="public-song-home"
              aria-label="Brad's Songbook"
            >
              <SongbookMark className="size-6" />
              <span className="public-song-home-label">
                Brad&apos;s Songbook
              </span>
            </Link>
            <TabsList aria-label="Chart View" className="public-song-view">
              <TabsTab value="chart">Chart</TabsTab>
              <TabsTab value="lyrics">Lyrics</TabsTab>
            </TabsList>
            <div
              className="public-song-tools"
              role="toolbar"
              aria-label="Singer Tools"
            >
              <Select
                items={keyItems}
                value={song.key}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    commitSong(transposeToKey(song, value, preference));
                  }
                }}
              >
                <SelectTrigger
                  size="sm"
                  className="w-[4.5rem] min-w-0 shrink-0"
                  aria-label="Key"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectPopup>
                  {keyItems.map((key) => (
                    <SelectItem key={key.value} value={key.value}>
                      {key.label}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>

              <Select
                items={accidentalItems}
                value={preference}
                onValueChange={(value) => {
                  if (
                    typeof value === "string" &&
                    isAccidentalPreference(value)
                  ) {
                    commitSong(respellSong(song, value), value);
                  }
                }}
              >
                <SelectTrigger
                  size="sm"
                  className="w-[5.75rem] min-w-0 shrink-0"
                  aria-label="Accidentals"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectPopup>
                  {accidentalItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>

              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    commitSong(transposeByStep(song, -1, preference))
                  }
                  aria-label="Transpose Down"
                >
                  -1
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    commitSong(transposeByStep(song, 1, preference))
                  }
                  aria-label="Transpose Up"
                >
                  +1
                </Button>
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setPreference("auto");
                  setSong(cloneSong(publishedSong));
                  router.replace(`/songs/${publishedSong.id}`, {
                    scroll: false,
                  });
                  announce(`Key ${publishedSong.key}`);
                }}
              >
                <RotateCcw />
                Reset to Original Key
              </Button>

              <TooltipProvider delay={400}>
                <Group aria-label="Zoom">
                  <ZoomButton
                    label="Zoom Out"
                    onClick={() =>
                      setZoom((current) =>
                        Math.max(0.5, Number((current - 0.1).toFixed(2))),
                      )
                    }
                  >
                    <ZoomOut />
                  </ZoomButton>
                  <ZoomButton label="Fit" onClick={() => setZoom(1)}>
                    <Scan />
                  </ZoomButton>
                  <ZoomButton
                    label="Zoom In"
                    onClick={() =>
                      setZoom((current) =>
                        Math.min(1.6, Number((current + 0.1).toFixed(2))),
                      )
                    }
                  >
                    <ZoomIn />
                  </ZoomButton>
                </Group>
              </TooltipProvider>

              <Button
                size="sm"
                variant="outline"
                loading={exporting}
                onClick={() => {
                  void handleExportPdf();
                }}
              >
                Export PDF
              </Button>
            </div>
            <ThemeSelector />
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="min-h-0 flex-1">
          <p className="sr-only" aria-live="polite">
            {announcement}
          </p>
          <TabsPanel value="chart" className="min-h-0">
            {view === "chart" ? (
              <>
                <p className="chart-pan-cue">
                  Swipe sideways to see the full chart.
                </p>
                <ChartDocument song={song} zoom={zoom} />
              </>
            ) : null}
          </TabsPanel>
          <TabsPanel value="lyrics" className="min-h-0">
            {view === "lyrics" ? (
              <ChartDocument song={song} zoom={zoom} lyricsOnly />
            ) : null}
          </TabsPanel>
        </main>
      </Tabs>
    </div>
  );
}
