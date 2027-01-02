"use client";

import { Trash } from "lucide-react";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { ChartChordLine } from "@/components/song-library/chart-chord-line";
import { ChordFormSelectionProvider } from "@/components/song-library/chord-diagram-popover";
import { SongListenLinks } from "@/components/song-library/song-listen-links";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  MAX_CHART_LINE_LENGTH,
  chartLineLength,
  findOverlongChartLines,
} from "@/lib/chart/line-length";
import { isChordLine } from "@/lib/chords/parse";
import type { AccidentalPreference } from "@/lib/chords/keys";
import {
  capoMetaText,
  soundingLineFromCapo,
  viewSections,
} from "@/lib/library/ops";
import { clampCapo } from "@/lib/library/song-defaults";
import type { ChartSection, Song } from "@/lib/library/types";

function lineField(sectionId: string, lineIndex: number): string {
  return `${sectionId}-${lineIndex}`;
}

function lineSelector(sectionId: string, lineIndex: number): string {
  return `[data-chart-line="${lineField(sectionId, lineIndex)}"]`;
}

/**
 * The text as typed in the focused line. With a capo on, a line is stored
 * sounding and shown as shapes, and that round trip realigns chords and drops
 * trailing spaces, so the input cannot be driven by the stored line mid-edit.
 */
type TypedLine = {
  field: string;
  typed: string;
  stored: string;
  capo: number;
  preference: AccidentalPreference;
};

function focusLine(sectionId: string, lineIndex: number): void {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLInputElement>(
      lineSelector(sectionId, lineIndex),
    );
    field?.focus();
    const length = field?.value.length ?? 0;
    field?.setSelectionRange(length, length);
  });
}

export function ChartDocument({
  song,
  zoom,
  editing = false,
  lyricsOnly = false,
  preference = "auto",
  cowboyChords,
  onChange,
}: {
  song: Song;
  zoom: number;
  editing?: boolean;
  lyricsOnly?: boolean;
  preference?: AccidentalPreference;
  cowboyChords?: boolean;
  onChange?: (song: Song) => void;
}) {
  const capo = clampCapo(song.capo);
  const [sectionToDelete, setSectionToDelete] = useState<string | null>(null);
  const [typedLine, setTypedLine] = useState<TypedLine | null>(null);
  if (!editing && typedLine !== null) {
    setTypedLine(null);
  }
  const displaySections = viewSections(song, {
    editing,
    preference,
    cowboyChords,
  });
  const capoNote = capoMetaText(song, preference);
  const soundingLine = (line: string) =>
    soundingLineFromCapo(line, song, preference);
  const pendingSection = song.sections.find(
    (section) => section.id === sectionToDelete,
  );
  const overlongLines = editing ? findOverlongChartLines(displaySections) : [];

  const update = (patch: Partial<Song>) => {
    onChange?.({ ...song, ...patch });
  };

  const updateSection = (sectionId: string, patch: Partial<ChartSection>) => {
    update({
      sections: song.sections.map((section) =>
        section.id === sectionId ? { ...section, ...patch } : section,
      ),
    });
  };

  const updateLine = (sectionId: string, lineIndex: number, text: string) => {
    const section = song.sections.find((item) => item.id === sectionId);
    if (!section) {
      return;
    }
    const stored = soundingLine(text);
    const lines = [...section.lines];
    lines[lineIndex] = stored;
    if (capo > 0) {
      setTypedLine({
        field: lineField(sectionId, lineIndex),
        typed: text,
        stored,
        capo,
        preference,
      });
    } else if (typedLine !== null) {
      setTypedLine(null);
    }
    updateSection(sectionId, { lines });
  };

  const lineValue = (sectionId: string, lineIndex: number, line: string) => {
    if (
      !typedLine ||
      typedLine.field !== lineField(sectionId, lineIndex) ||
      typedLine.capo !== capo ||
      typedLine.preference !== preference
    ) {
      return line;
    }
    const stored = song.sections.find((item) => item.id === sectionId)?.lines[
      lineIndex
    ];
    return stored === typedLine.stored ? typedLine.typed : line;
  };

  const insertLine = (
    sectionId: string,
    lineIndex: number,
    value: string,
    caret: number,
  ) => {
    const section = song.sections.find((item) => item.id === sectionId);
    if (!section) {
      return;
    }
    const before = value.slice(0, caret);
    const after = value.slice(caret);
    const lines = [...section.lines];
    lines[lineIndex] = soundingLine(before);
    lines.splice(lineIndex + 1, 0, soundingLine(after));
    updateSection(sectionId, { lines });
    focusLine(sectionId, lineIndex + 1);
  };

  const sectionHasContent = (section: ChartSection) =>
    section.lines.length > 1 ||
    section.lines.some((line) => line.trim() !== "");

  const deleteSection = (sectionId: string) => {
    if (song.sections.length <= 1) {
      return;
    }
    update({
      sections: song.sections.filter((section) => section.id !== sectionId),
    });
    setSectionToDelete(null);
  };

  const requestDeleteSection = (sectionId: string) => {
    const section = song.sections.find((item) => item.id === sectionId);
    if (!section || song.sections.length <= 1) {
      return;
    }
    if (!sectionHasContent(section)) {
      deleteSection(sectionId);
      return;
    }
    setSectionToDelete(sectionId);
  };

  const removeLine = (sectionId: string, lineIndex: number) => {
    const section = song.sections.find((item) => item.id === sectionId);
    if (!section) {
      return;
    }
    if (section.lines.length <= 1) {
      return;
    }
    const lines = section.lines.filter((_, index) => index !== lineIndex);
    updateSection(sectionId, { lines });
    focusLine(sectionId, Math.max(0, lineIndex - 1));
  };

  const handleLineKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    sectionId: string,
    lineIndex: number,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      insertLine(
        sectionId,
        lineIndex,
        event.currentTarget.value,
        event.currentTarget.selectionStart ?? event.currentTarget.value.length,
      );
      return;
    }

    if (
      event.key === "Backspace" &&
      event.currentTarget.value === "" &&
      (event.currentTarget.selectionStart ?? 0) === 0
    ) {
      event.preventDefault();
      removeLine(sectionId, lineIndex);
    }
  };

  return (
    <ChordFormSelectionProvider>
      <div className="chart-stage">
      <article
        className="chart-page"
        data-editing={editing ? "true" : undefined}
        data-lyrics-only={lyricsOnly && !editing ? "true" : undefined}
        style={{ "--chart-zoom": zoom } as CSSProperties}
      >
        <header className="chart-header">
          {lyricsOnly && !editing ? null : (
            <div className="chart-meta">
              {editing ? (
                <span className="chart-meta-fields">
                  <label>
                    Time Signature:{" "}
                    <input
                      className="chart-meta-field"
                      value={song.timeSignature}
                      aria-label="Time Signature"
                      onChange={(event) =>
                        update({ timeSignature: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    BPM:{" "}
                    <input
                      className="chart-meta-field"
                      value={song.bpm}
                      aria-label="BPM"
                      onChange={(event) => update({ bpm: event.target.value })}
                    />
                  </label>
                  <label>
                    Original Key:{" "}
                    <input
                      className="chart-meta-field"
                      value={song.key}
                      aria-label="Original Key"
                      onChange={(event) => update({ key: event.target.value })}
                    />
                  </label>
                  {capoNote ? <span>{capoNote}</span> : null}
                </span>
              ) : (
                <span className="chart-meta-left">
                  <span>Time Signature: {song.timeSignature}</span>
                  <span>BPM: {song.bpm}</span>
                  <span>Original Key: {song.key}</span>
                  {capoNote ? <span>{capoNote}</span> : null}
                </span>
              )}
            </div>
          )}
          {editing ? (
            <>
              <input
                className="chart-title chart-field"
                value={song.title}
                aria-label="Title"
                onChange={(event) => update({ title: event.target.value })}
              />
              <input
                className="chart-artist chart-field"
                value={song.artist}
                aria-label="Artist"
                onChange={(event) => update({ artist: event.target.value })}
              />
            </>
          ) : (
            <>
              <h1 className="chart-title">{song.title}</h1>
              <p className="chart-artist">{song.artist}</p>
            </>
          )}
        </header>

        <div className="chart-body">
          {displaySections.map((section) => {
            const lines = section.lines.length > 0 ? section.lines : [""];
            const lyricLines =
              lyricsOnly && !editing
                ? lines.filter((line) => !isChordLine(line))
                : lines;
            const visibleLines =
              lyricsOnly && !editing && lyricLines.length === 0
                ? [""]
                : lyricLines;
            return (
              <section key={section.id} className="chart-section">
                {editing && song.sections.length > 1 ? (
                  <button
                    type="button"
                    className="chart-section-delete"
                    aria-label="Delete Section"
                    onClick={() => requestDeleteSection(section.id)}
                  >
                    <Trash />
                  </button>
                ) : null}
                {visibleLines.map((line, lineIndex) => (
                  <div key={`${section.id}-${lineIndex}`} className="chart-row">
                    {lineIndex === 0 ? (
                      editing ? (
                        <input
                          className="chart-section-label chart-field"
                          value={section.label}
                          aria-label="Section Label"
                          onChange={(event) =>
                            updateSection(section.id, {
                              label: event.target.value,
                            })
                          }
                        />
                      ) : (
                        <p className="chart-section-label">{section.label}</p>
                      )
                    ) : (
                      <span className="chart-section-label" />
                    )}
                    {editing ? (
                      <input
                        className="chart-line chart-field"
                        data-chart-line={lineField(section.id, lineIndex)}
                        data-overlong={
                          chartLineLength(lineValue(section.id, lineIndex, line)) >
                          MAX_CHART_LINE_LENGTH
                            ? "true"
                            : undefined
                        }
                        value={lineValue(section.id, lineIndex, line)}
                        spellCheck={false}
                        aria-label="Chart Line"
                        onBlur={() => setTypedLine(null)}
                        onChange={(event) =>
                          updateLine(section.id, lineIndex, event.target.value)
                        }
                        onKeyDown={(event) =>
                          handleLineKeyDown(event, section.id, lineIndex)
                        }
                      />
                    ) : !lyricsOnly && isChordLine(line) ? (
                      <ChartChordLine line={line} />
                    ) : (
                      <p className="chart-line">{line || " "}</p>
                    )}
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      </article>

      <div className="chart-extras">
        {editing && overlongLines.length > 0 ? (
          <Alert variant="warning" role="status">
            <AlertTitle>Long Lines</AlertTitle>
            <AlertDescription>
              <p>
                {overlongLines.length === 1
                  ? "1 line is"
                  : `${overlongLines.length} lines are`}{" "}
                longer than {MAX_CHART_LINE_LENGTH} characters and can run off
                the chart.
              </p>
              <ul className="chart-line-warnings">
                {overlongLines.map((item) => (
                  <li key={`${item.sectionIndex}-${item.lineIndex}`}>
                    {item.sectionLabel || "Section"} line {item.lineIndex + 1}:{" "}
                    {item.length} characters, {item.overflowBy} over
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}
        {editing ? (
          <SongListenLinks song={song} editing onChange={onChange} />
        ) : null}
      </div>

      <AlertDialog
        open={sectionToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSectionToDelete(null);
          }
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Section</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingSection
                ? `${pendingSection.label || "This section"} will be removed from the chart.`
                : "This section will be removed from the chart."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              Cancel
            </AlertDialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                if (!sectionToDelete) {
                  return;
                }
                deleteSection(sectionToDelete);
              }}
            >
              <Trash />
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
      </div>
    </ChordFormSelectionProvider>
  );
}
