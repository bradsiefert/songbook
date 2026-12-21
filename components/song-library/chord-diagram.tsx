import type { GuitarVoicing } from "@/lib/chords/diagrams";

const STRING_COUNT = 6;
const FRET_COUNT = 5;
const WIDTH = 72;
const HEIGHT = 88;
const LEFT = 12;
const TOP = 16;
const STRING_GAP = 9.6;
const FRET_GAP = 12;

function fretWindow(frets: number[]): number {
  const pressed = frets.filter((fret) => fret > 0);
  if (pressed.length === 0) {
    return 1;
  }
  const min = Math.min(...pressed);
  const max = Math.max(...pressed);
  if (max <= FRET_COUNT) {
    return 1;
  }
  return min;
}

export function ChordDiagram({
  chord,
  voicing,
  formLabel,
}: {
  chord: string;
  voicing?: GuitarVoicing | null;
  formLabel?: string;
}) {
  if (!voicing) {
    return (
      <figure className="chord-diagram">
        <figcaption className="chord-diagram-name">{chord}</figcaption>
        {formLabel ? (
          <p className="chord-diagram-form">{formLabel}</p>
        ) : null}
      </figure>
    );
  }

  const baseFret = fretWindow(voicing.frets);
  const showNut = baseFret === 1;
  const label =
    formLabel ?? (voicing.form ? `${voicing.form} Form` : undefined);

  return (
    <figure className="chord-diagram">
      <figcaption className="chord-diagram-name">{chord}</figcaption>
      {label ? <p className="chord-diagram-form">{label}</p> : null}
      <svg
        className="chord-diagram-svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={
          label
            ? `${chord} guitar chord diagram, ${label}`
            : `${chord} guitar chord diagram`
        }
      >
        {showNut ? (
          <rect
            x={LEFT}
            y={TOP - 3}
            width={STRING_GAP * (STRING_COUNT - 1)}
            height={3}
            className="chord-diagram-nut"
          />
        ) : (
          <text
            x={LEFT - 8}
            y={TOP + FRET_GAP * 0.7}
            className="chord-diagram-fret-label"
          >
            {baseFret}
          </text>
        )}
        {Array.from({ length: FRET_COUNT + 1 }, (_, index) => (
          <line
            key={`fret-${index}`}
            x1={LEFT}
            x2={LEFT + STRING_GAP * (STRING_COUNT - 1)}
            y1={TOP + index * FRET_GAP}
            y2={TOP + index * FRET_GAP}
            className="chord-diagram-line"
          />
        ))}
        {Array.from({ length: STRING_COUNT }, (_, index) => (
          <line
            key={`string-${index}`}
            x1={LEFT + index * STRING_GAP}
            x2={LEFT + index * STRING_GAP}
            y1={TOP}
            y2={TOP + FRET_COUNT * FRET_GAP}
            className="chord-diagram-line"
          />
        ))}
        {voicing.barre &&
        voicing.barre.fret >= baseFret &&
        voicing.barre.fret < baseFret + FRET_COUNT ? (
          <rect
            x={LEFT + voicing.barre.from * STRING_GAP - 3}
            y={TOP + (voicing.barre.fret - baseFret) * FRET_GAP + 3}
            width={(voicing.barre.to - voicing.barre.from) * STRING_GAP + 6}
            height={6}
            rx={3}
            className="chord-diagram-barre"
          />
        ) : null}
        {voicing.frets.map((fret, index) => {
          const x = LEFT + index * STRING_GAP;
          if (fret < 0) {
            return (
              <text
                key={`mute-${index}`}
                x={x}
                y={TOP - 6}
                className="chord-diagram-marker"
              >
                x
              </text>
            );
          }
          if (fret === 0) {
            return (
              <circle
                key={`open-${index}`}
                cx={x}
                cy={TOP - 8}
                r={2.4}
                className="chord-diagram-open"
              />
            );
          }
          if (fret < baseFret || fret >= baseFret + FRET_COUNT) {
            return null;
          }
          return (
            <circle
              key={`dot-${index}`}
              cx={x}
              cy={TOP + (fret - baseFret) * FRET_GAP + FRET_GAP / 2}
              r={3.2}
              className="chord-diagram-dot"
            />
          );
        })}
      </svg>
    </figure>
  );
}
