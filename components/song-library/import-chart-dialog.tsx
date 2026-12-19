"use client";

import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CopyIcon,
  LinkIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { chartHasReadableContent } from "@/lib/import/chart-text";
import { parseChartFile, IMPORT_FILE_ACCEPT } from "@/lib/import/file";
import { parseHtmlChart } from "@/lib/import/html";
import { findMatchingSong } from "@/lib/import/match";
import { sourceLabelFromUrl } from "@/lib/import/source";
import { songFromDraft } from "@/lib/import/to-song";
import type { ChartDraft, ChartParseResult } from "@/lib/import/types";
import type { Song } from "@/lib/library/types";
import { cn } from "@/lib/utils";

const URL_CHART_MISSING =
  "That page did not include a readable chord chart. Save the page as HTML, PDF, or Pages and import the file.";

function previewLines(draft: ChartDraft): string[] {
  const lines: string[] = [];
  for (const section of draft.sections) {
    lines.push(section.label);
    lines.push(...section.lines.slice(0, 6));
    if (lines.length >= 14) {
      break;
    }
  }
  return lines.slice(0, 14);
}

export function ImportChartDialog({
  open,
  songs,
  collectionIds,
  onOpenChange,
  onAdd,
  onReplace,
}: {
  open: boolean;
  songs: Song[];
  collectionIds: string[];
  onOpenChange: (open: boolean) => void;
  onAdd: (song: Song) => void;
  onReplace: (song: Song) => void;
}) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ChartParseResult | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [key, setKey] = useState("");

  const reset = () => {
    setUrl("");
    setBusy(false);
    setError(null);
    setResult(null);
    setTitle("");
    setArtist("");
    setKey("");
  };

  const showResult = (next: ChartParseResult) => {
    setResult(next);
    setTitle(next.draft.title);
    setArtist(next.draft.artist);
    setKey(next.draft.key);
    setError(null);
  };

  const handleFile = useCallback(async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      showResult(await parseChartFile(file.name, bytes));
    } catch (caught) {
      setResult(null);
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not read that chart file.",
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: IMPORT_FILE_ACCEPT,
    maxFiles: 1,
    disabled: busy,
    onDrop: (files) => {
      const file = files[0];
      if (file) {
        void handleFile(file);
      }
    },
    onDropRejected: () => {
      setError("Import a Pages file, PDF, or saved HTML page.");
    },
  });

  const handleUrl = async () => {
    const nextUrl = url.trim();
    if (!nextUrl) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: nextUrl }),
      });
      const payload: unknown = await response.json();
      if (
        !response.ok ||
        !payload ||
        typeof payload !== "object" ||
        !("html" in payload) ||
        typeof payload.html !== "string"
      ) {
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : URL_CHART_MISSING;
        throw new Error(message);
      }
      const finalUrl =
        "url" in payload && typeof payload.url === "string"
          ? payload.url
          : nextUrl;
      const parsed = parseHtmlChart(payload.html, {
        sourceLabel: sourceLabelFromUrl(finalUrl),
        sourceUrl: finalUrl,
      });
      if (
        !chartHasReadableContent(parsed) ||
        parsed.warnings.some((warning) => warning.includes("chord lines"))
      ) {
        throw new Error(URL_CHART_MISSING);
      }
      showResult(parsed);
    } catch (caught) {
      setResult(null);
      setError(caught instanceof Error ? caught.message : URL_CHART_MISSING);
    } finally {
      setBusy(false);
    }
  };

  const draft = useMemo(() => {
    if (!result) {
      return null;
    }
    return {
      ...result.draft,
      title: title.trim() || result.draft.title,
      artist: artist.trim() || result.draft.artist,
      key: key.trim() || result.draft.key,
    };
  }, [artist, key, result, title]);

  const match = draft
    ? findMatchingSong(songs, draft.title, draft.artist)
    : null;

  const commit = (mode: "add" | "replace") => {
    if (!draft) {
      return;
    }
    if (mode === "replace" && match) {
      const next = songFromDraft(draft, match.collectionIds, match.id);
      onReplace(next);
    } else {
      onAdd(songFromDraft(draft, collectionIds));
    }
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reset();
        }
        onOpenChange(next);
      }}
    >
      <DialogPopup className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Import Chart</DialogTitle>
          <DialogDescription>
            Add one chart from a Pages file, PDF, saved HTML page, or a single
            URL. Preview it before it goes into the library.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col gap-4">
          {result && draft ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Title</FieldLabel>
                  <Input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel>Artist</FieldLabel>
                  <Input
                    value={artist}
                    onChange={(event) => setArtist(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel>Key</FieldLabel>
                  <Input
                    value={key}
                    onChange={(event) => setKey(event.target.value)}
                  />
                </Field>
              </div>
              {result.warnings.length > 0 ? (
                <Alert variant="warning">
                  <AlertTitle>Check This Chart</AlertTitle>
                  <AlertDescription>
                    {result.warnings.map((warning) => (
                      <p key={warning}>{warning}</p>
                    ))}
                  </AlertDescription>
                </Alert>
              ) : null}
              {match ? (
                <Alert>
                  <AlertTitle>Song Already in Library</AlertTitle>
                  <AlertDescription>
                    {match.title} by {match.artist} is already here. Add a copy
                    or replace that chart.
                  </AlertDescription>
                </Alert>
              ) : null}
              <div>
                <p className="mb-2 text-sm font-medium">Preview</p>
                <pre className="bg-muted max-h-56 overflow-auto rounded-lg p-3 font-mono text-xs leading-5 whitespace-pre-wrap">
                  {previewLines(draft).join("\n")}
                </pre>
              </div>
            </>
          ) : (
            <>
              <div
                {...getRootProps()}
                className={cn(
                  "cursor-pointer rounded-xl border border-dashed px-4 py-8 text-center text-sm",
                  isDragActive ? "border-ring bg-accent/40" : "bg-muted/40",
                )}
              >
                <input {...getInputProps()} />
                <p className="font-medium">Drop a Chart File</p>
                <p className="text-muted-foreground mt-1">
                  Pages, PDF, or saved HTML. Click to choose a file.
                </p>
              </div>
              <Field>
                <FieldLabel>Chart URL</FieldLabel>
                <div className="flex w-full gap-2">
                  <Input
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="https://tabs.ultimate-guitar.com/..."
                    aria-label="Chart URL"
                  />
                  <Button
                    variant="outline"
                    loading={busy}
                    onClick={() => {
                      void handleUrl();
                    }}
                  >
                    <LinkIcon />
                    Read URL
                  </Button>
                </div>
              </Field>
            </>
          )}
          {error ? (
            <Alert variant="error">
              <AlertTitle>Could Not Import</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </DialogPanel>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              if (result) {
                setResult(null);
                setError(null);
                return;
              }
              reset();
              onOpenChange(false);
            }}
          >
            {result ? (
              <>
                <ArrowLeftIcon />
                Back
              </>
            ) : (
              "Cancel"
            )}
          </Button>
          {result ? (
            match ? (
              <>
                <Button variant="outline" onClick={() => commit("add")}>
                  <CopyIcon />
                  Add Copy
                </Button>
                <Button onClick={() => commit("replace")}>
                  <ArrowsClockwiseIcon />
                  Replace
                </Button>
              </>
            ) : (
              <Button onClick={() => commit("add")}>
                <PlusIcon />
                Add to Songbook
              </Button>
            )
          ) : null}
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
