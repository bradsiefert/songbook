import { ChordDiagram } from "@/components/song-library/chord-diagram"
import { collectUniqueChords } from "@/lib/chords/diagrams"
import type { ChartSection } from "@/lib/library/types"

export function ChordDiagrams({ sections }: { sections: ChartSection[] }) {
  const chords = collectUniqueChords(sections)
  if (chords.length === 0) {
    return null
  }

  return (
    <section className="chord-diagrams" aria-label="Chord Diagrams">
      <h2 className="chord-diagrams-title">Chord Diagrams</h2>
      <div className="chord-diagrams-grid">
        {chords.map((chord) => (
          <ChordDiagram key={chord} chord={chord} />
        ))}
      </div>
    </section>
  )
}
