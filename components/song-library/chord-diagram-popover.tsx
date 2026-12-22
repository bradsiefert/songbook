"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChordDiagram } from "@/components/song-library/chord-diagram";
import { Button } from "@/components/ui/button";
import { PreviewCard, PreviewCardPopup } from "@/components/ui/preview-card";
import { lookupGuitarVoicings } from "@/lib/chords/diagrams";

const OPEN_DELAY_MS = 600;
const CLOSE_DELAY_MS = 300;

type ChordFormSelection = {
  getIndex: (chord: string) => number;
  setIndex: (chord: string, index: number) => void;
};

type ChordPreviewTarget = {
  chord: string;
  anchor: HTMLElement;
};

type ChordPreviewControls = {
  show: (chord: string, anchor: HTMLElement) => void;
  hide: () => void;
  keepOpen: () => void;
};

const ChordFormSelectionContext = createContext<ChordFormSelection | null>(
  null,
);

const ChordPreviewContext = createContext<ChordPreviewControls | null>(null);

function ChordPreviewBody({ chord }: { chord: string }) {
  const voicings = useMemo(() => lookupGuitarVoicings(chord), [chord]);
  const { getIndex, setIndex } = useChordFormSelection();
  const index =
    voicings.length === 0
      ? 0
      : ((getIndex(chord) % voicings.length) + voicings.length) %
        voicings.length;
  const voicing = voicings[index] ?? null;
  const canCycle = voicings.length > 1;

  const go = (delta: number) => {
    if (!canCycle) {
      return;
    }
    setIndex(chord, (index + delta + voicings.length) % voicings.length);
  };

  return (
    <>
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
    </>
  );
}

export function ChordFormSelectionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [indices, setIndices] = useState<Record<string, number>>({});
  const [target, setTarget] = useState<ChordPreviewTarget | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const clearTimers = () => {
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const show = useCallback((chord: string, anchor: HTMLElement) => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setTarget((current) => {
      if (current) {
        if (openTimer.current !== null) {
          clearTimeout(openTimer.current);
          openTimer.current = null;
        }
        return { chord, anchor };
      }
      if (openTimer.current !== null) {
        clearTimeout(openTimer.current);
      }
      openTimer.current = setTimeout(() => {
        openTimer.current = null;
        setTarget({ chord, anchor });
      }, OPEN_DELAY_MS);
      return current;
    });
  }, []);

  const hide = useCallback(() => {
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
    }
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setTarget(null);
    }, CLOSE_DELAY_MS);
  }, []);

  const keepOpen = useCallback(() => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const selection = useMemo(
    () => ({ getIndex, setIndex }),
    [getIndex, setIndex],
  );
  const preview = useMemo(
    () => ({ show, hide, keepOpen }),
    [hide, keepOpen, show],
  );

  return (
    <ChordFormSelectionContext.Provider value={selection}>
      <ChordPreviewContext.Provider value={preview}>
        {children}
        <PreviewCard
          open={target !== null}
          onOpenChange={(open) => {
            if (!open) {
              clearTimers();
              setTarget(null);
            }
          }}
        >
          {target ? (
            <PreviewCardPopup
              className="chord-diagram-popover"
              side="top"
              sideOffset={8}
              anchor={target.anchor}
              onPointerEnter={keepOpen}
              onPointerLeave={hide}
            >
              <ChordPreviewBody chord={target.chord} />
            </PreviewCardPopup>
          ) : null}
        </PreviewCard>
      </ChordPreviewContext.Provider>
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

function useChordPreview(): ChordPreviewControls {
  const value = useContext(ChordPreviewContext);
  if (!value) {
    throw new Error(
      "useChordPreview must be used within ChordFormSelectionProvider",
    );
  }
  return value;
}

export function ChordDiagramPopover({ chord }: { chord: string }) {
  const voicings = useMemo(() => lookupGuitarVoicings(chord), [chord]);
  const { getIndex, setIndex } = useChordFormSelection();
  const preview = useChordPreview();
  const index =
    voicings.length === 0
      ? 0
      : ((getIndex(chord) % voicings.length) + voicings.length) %
        voicings.length;
  const canCycle = voicings.length > 1;

  return (
    <button
      type="button"
      className="chart-chord-token"
      aria-label={`${chord} chord diagram`}
      onPointerEnter={(event) => preview.show(chord, event.currentTarget)}
      onPointerLeave={preview.hide}
      onFocus={(event) => preview.show(chord, event.currentTarget)}
      onBlur={preview.hide}
      onClick={() => {
        if (!canCycle) {
          return;
        }
        setIndex(chord, (index + 1) % voicings.length);
      }}
    >
      {chord}
    </button>
  );
}
