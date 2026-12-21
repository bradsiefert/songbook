"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ChordDiagram } from "@/components/song-library/chord-diagram";
import { Button } from "@/components/ui/button";
import {
  PreviewCard,
  PreviewCardPopup,
  PreviewCardTrigger,
} from "@/components/ui/preview-card";
import { lookupGuitarVoicings } from "@/lib/chords/diagrams";

type ChordFormSelection = {
  getIndex: (chord: string) => number;
  setIndex: (chord: string, index: number) => void;
};

const ChordFormSelectionContext = createContext<ChordFormSelection | null>(
  null,
);

export function ChordFormSelectionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [indices, setIndices] = useState<Record<string, number>>({});

  const getIndex = useCallback(
    (chord: string) => indices[chord] ?? 0,
    [indices],
  );

  const setIndex = useCallback((chord: string, index: number) => {
    setIndices((current) => {
      if (current[chord] === index) {
        return current;
      }
      return { ...current, [chord]: index };
    });
  }, []);

  const value = useMemo(
    () => ({ getIndex, setIndex }),
    [getIndex, setIndex],
  );

  return (
    <ChordFormSelectionContext.Provider value={value}>
      {children}
    </ChordFormSelectionContext.Provider>
  );
}

function useChordFormSelection(): ChordFormSelection {
  const value = useContext(ChordFormSelectionContext);
  if (!value) {
    throw new Error(
      "useChordFormSelection must be used within ChordFormSelectionProvider",
    );
  }
  return value;
}

export function ChordDiagramPopover({ chord }: { chord: string }) {
  const voicings = useMemo(() => lookupGuitarVoicings(chord), [chord]);
  const { getIndex, setIndex } = useChordFormSelection();
  const index =
    voicings.length === 0 ? 0 : ((getIndex(chord) % voicings.length) + voicings.length) % voicings.length;
  const voicing = voicings[index] ?? null;
  const canCycle = voicings.length > 1;

  const go = (delta: number) => {
    if (!canCycle) {
      return;
    }
    setIndex(chord, (index + delta + voicings.length) % voicings.length);
  };

  return (
    <PreviewCard>
      <PreviewCardTrigger
        render={
          <button
            type="button"
            className="chart-chord-token"
            aria-label={`${chord} chord diagram`}
            onClick={(event) => {
              if (!canCycle) {
                return;
              }
              event.preventDefault();
              go(1);
            }}
          />
        }
      >
        {chord}
      </PreviewCardTrigger>
      <PreviewCardPopup
        className="chord-diagram-popover"
        side="top"
        sideOffset={8}
      >
        <ChordDiagram chord={chord} voicing={voicing} />
        {canCycle ? (
          <div className="chord-diagram-cycle">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="Previous Chord Form"
              onClick={() => go(-1)}
            >
              <ChevronLeft />
            </Button>
            <span className="chord-diagram-cycle-label">
              {index + 1} / {voicings.length}
            </span>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="Next Chord Form"
              onClick={() => go(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : null}
      </PreviewCardPopup>
    </PreviewCard>
  );
}
