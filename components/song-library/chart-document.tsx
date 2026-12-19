"use client";

import type { KeyboardEvent } from "react";
import { chartSourceText } from "@/lib/chart/layout";
import type { ChartSection, Song } from "@/lib/library/types";
import { safeHttpUrl } from "@/lib/pdf/safe-url";

function lineSelector(sectionId: string, lineIndex: number): string {
  return `[data-chart-line="${sectionId}-${lineIndex}"]`;
}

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
  onChange,
}: {
  song: Song;
  zoom: number;
  editing?: boolean;
  onChange?: (song: Song) => void;
}) {
  const sourceHref = safeHttpUrl(song.sourceUrl);
  const sourceText = chartSourceText(song.sourceLabel, song.sourceUrl);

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
    const lines = [...section.lines];
    lines[lineIndex] = text;
    updateSection(sectionId, { lines });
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
    lines[lineIndex] = before;
    lines.splice(lineIndex + 1, 0, after);
    updateSection(sectionId, { lines });
    focusLine(sectionId, lineIndex + 1);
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
    <div className="chart-stage">
      <article className="chart-page" style={{ zoom }}>
        <header className="chart-header">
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
              </span>
            ) : (
              <span className="chart-meta-left">
                <span>Time Signature: {song.timeSignature}</span>
                <span>BPM: {song.bpm}</span>
                <span>Original Key: {song.key}</span>
              </span>
            )}
            {editing ? (
              <label>
                Source:{" "}
                <input
                  className="chart-meta-field"
                  value={song.sourceLabel}
                  aria-label="Source Label"
                  onChange={(event) =>
                    update({ sourceLabel: event.target.value })
                  }
                />
              </label>
            ) : sourceHref && sourceText ? (
              <a href={sourceHref} target="_blank" rel="noreferrer">
                {sourceText}
              </a>
            ) : sourceText ? (
              <span>{sourceText}</span>
            ) : null}
          </div>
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
          {song.sections.map((section) => {
            const lines = section.lines.length > 0 ? section.lines : [""];
            return (
              <section key={section.id} className="chart-section">
                {lines.map((line, lineIndex) => (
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
                        data-chart-line={`${section.id}-${lineIndex}`}
                        value={line}
                        spellCheck={false}
                        aria-label="Chart Line"
                        onChange={(event) =>
                          updateLine(section.id, lineIndex, event.target.value)
                        }
                        onKeyDown={(event) =>
                          handleLineKeyDown(event, section.id, lineIndex)
                        }
                      />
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
    </div>
  );
}
