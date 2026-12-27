"use client";

import type { ReactNode } from "react";
import { ChordDiagramPopover } from "@/components/song-library/chord-diagram-popover";
import {
  isSpecialChordToken,
  parseChord,
  tokenizeChordLine,
} from "@/lib/chords/parse";

export function ChartChordLine({ line }: { line: string }) {
  const tokens = tokenizeChordLine(line);
  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const token of tokens) {
    if (token.start > cursor) {
      parts.push(line.slice(cursor, token.start));
    }
    if (!isSpecialChordToken(token.chord) && parseChord(token.chord)) {
      parts.push(
        token.prefix,
        <ChordDiagramPopover
          key={`${token.start}-${token.text}`}
          chord={token.chord}
        />,
        token.suffix,
      );
    } else {
      parts.push(
        <span key={`${token.start}-${token.text}`}>{token.text}</span>,
      );
    }
    cursor = token.end;
  }

  if (cursor < line.length) {
    parts.push(line.slice(cursor));
  }

  return <p className="chart-line">{parts.length > 0 ? parts : " "}</p>;
}
