"use client";

import {
  FileDown,
  Guitar,
  RotateCcw,
  Scan,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ChartDocument } from "@/components/song-library/chart-document";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { SongListenHeader } from "@/components/song-library/song-listen-links";
import { ThemeSelector } from "@/components/song-library/theme-selector";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Group } from "@/components/ui/group";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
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
import { stepSongId } from "@/lib/library/step-song";
import { CAPO_OPTIONS } from "@/lib/library/capo";
import { clampCapo } from "@/lib/library/song-defaults";
import type { Song } from "@/lib/library/types";
import { hydratePublicSong } from "@/lib/published/public-song";
import type { PublishedSongNeighbor } from "@/lib/published/types";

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
  neighborSongs,
}: {
  publishedSong: Song;
  neighborSongs: PublishedSongNeighbor[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const publishedChart = useMemo(
    () => hydratePublicSong(publishedSong),
    [publishedSong],
  );
  const initialKey = searchParams.get("key");
  const [view, setView] = useState<"chart" | "lyrics">("chart");
  const [preference, setPreference] = useState<AccidentalPreference>("auto");
  const [song, setSong] = useState(() =>
    applyVisitorKey(publishedChart, initialKey, "auto"),
  );
  const [routeSongId, setRouteSongId] = useState(publishedChart.id);
  const [zoom, setZoom] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  if (publishedChart.id !== routeSongId) {
    setRouteSongId(publishedChart.id);
    setPreference("auto");
    setView("chart");
    setZoom(1);
    setSong(applyVisitorKey(publishedChart, initialKey, "auto"));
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

  const writeKey = useCallback(
    (nextKey: string) => {
      window.history.replaceState(
        window.history.state,
        "",
        songHref(publishedChart.id, nextKey, publishedChart.key),
      );
    },
    [publishedChart.id, publishedChart.key],
  );

  const commitSong = useCallback(
    (next: Song, nextPreference: AccidentalPreference = preference) => {
      setSong(next);
      setPreference(nextPreference);
      writeKey(next.key);
      announce(`Key ${next.key}`);
    },
    [preference, writeKey],
  );

  useEffect(() => {
    const syncFromLocation = () => {
      const nextKey = new URLSearchParams(window.location.search).get("key");
      setSong(applyVisitorKey(publishedChart, nextKey, preference));
    };
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, [preference, publishedChart]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreShortcut(event)) {
        return;
      }

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

      if (key === "[" || key === "]") {
        const nextId = stepSongId(
          neighborSongs,
          publishedChart.id,
          key === "]" ? 1 : -1,
        );
        if (!nextId || nextId === publishedChart.id) {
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
        setSong(cloneSong(publishedChart));
        writeKey(publishedChart.key);
        announce(`Key ${publishedChart.key}`);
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
    publishedChart,
    router,
    song,
    writeKey,
  ]);

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const { downloadPdf, exportSongPdf, loadBrowserChartFonts } =
        await import("@/lib/pdf/export-chart");
      const fonts = await loadBrowserChartFonts();
      const bytes = await exportSongPdf(song, fonts, preference);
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
            announce(value === "chart" ? "Chord Chart" : "Lyrics Only");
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
              transitionTypes={["nav-back"]}
            >
              <SongbookMark className="size-6" />
              <span className="public-song-home-label">
                Brad&apos;s Songbook
              </span>
            </Link>
            <TabsList
              aria-label="Chart View"
              className="public-song-view"
              size="sm"
              variant="primary-outline"
            >
              <TabsTab value="chart">Chord Chart</TabsTab>
              <TabsTab value="lyrics">Lyrics Only</TabsTab>
            </TabsList>
            <div
              className="public-song-tools"
              role="toolbar"
              aria-label="Singer Tools"
            >
              <SongListenHeader song={song} />
              <Sheet>
                <SheetTrigger render={<Button size="sm" variant="outline" />}>
                  <SlidersHorizontal />
                  Music Options
                </SheetTrigger>
                <SheetPopup side="right" className="public-song-music-sheet">
                  <SheetHeader>
                    <SheetTitle>Music Options</SheetTitle>
                  </SheetHeader>
                  <SheetPanel>
                    <div className="public-song-music-options">
                      <Field>
                        <FieldLabel>Key</FieldLabel>
                        <Select
                          items={keyItems}
                          value={song.key}
                          onValueChange={(value) => {
                            if (typeof value === "string") {
                              commitSong(
                                transposeToKey(song, value, preference),
                              );
                            }
                          }}
                        >
                          <SelectTrigger
                            size="sm"
                            className="w-full min-w-0"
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
                      </Field>

                      <Field>
                        <FieldLabel>Accidentals</FieldLabel>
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
                            className="w-full min-w-0"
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
                      </Field>

                      <div className="public-song-music-transpose">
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

                      <Toggle
                        size="sm"
                        variant="outline"
                        className="w-full"
                        pressed={song.cowboyChords}
                        onPressedChange={(pressed) => {
                          setSong({ ...song, cowboyChords: pressed });
                          announce(
                            pressed ? "Cowboy Chords on" : "Cowboy Chords off",
                          );
                        }}
                      >
                        <Guitar />
                        Cowboy Chords
                      </Toggle>

                      <Field>
                        <FieldLabel>Capo</FieldLabel>
                        <Select
                          items={CAPO_OPTIONS}
                          value={String(clampCapo(song.capo))}
                          onValueChange={(value) => {
                            if (typeof value === "string") {
                              const capo = clampCapo(Number(value));
                              setSong({ ...song, capo });
                              announce(capo === 0 ? "No Capo" : `Capo ${capo}`);
                            }
                          }}
                        >
                          <SelectTrigger
                            size="sm"
                            className="w-full min-w-0"
                            aria-label="Capo"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectPopup>
                            {CAPO_OPTIONS.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectPopup>
                        </Select>
                      </Field>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPreference("auto");
                          setSong(cloneSong(publishedChart));
                          writeKey(publishedChart.key);
                          announce(`Key ${publishedChart.key}`);
                        }}
                      >
                        <RotateCcw />
                        Reset to Original Key
                      </Button>
                    </div>
                  </SheetPanel>
                </SheetPopup>
              </Sheet>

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
                <FileDown />
                Export PDF
              </Button>
            </div>
            <div className="public-song-chrome">
              <ThemeSelector />
            </div>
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
                <ChartDocument
                  song={song}
                  zoom={zoom}
                  preference={preference}
                />
              </>
            ) : null}
          </TabsPanel>
          <TabsPanel value="lyrics" className="min-h-0">
            {view === "lyrics" ? (
              <ChartDocument
                song={song}
                zoom={zoom}
                lyricsOnly
                preference={preference}
              />
            ) : null}
          </TabsPanel>
        </main>
      </Tabs>
    </div>
  );
}
