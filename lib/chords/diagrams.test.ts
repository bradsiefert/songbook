import { describe, expect, it } from "vitest"
import {
  collectUniqueChords,
  lookupGuitarVoicing,
} from "@/lib/chords/diagrams"

describe("collectUniqueChords", () => {
  it("lists each displayed chord once in first-seen order", () => {
    expect(
      collectUniqueChords([
        { lines: ["Em7   D  G/B", "Lyric line", "G  Em7"] },
      ]),
    ).toEqual(["Em7", "D", "G/B", "G"])
  })
})

describe("lookupGuitarVoicing", () => {
  it("uses an open shape when one exists", () => {
    expect(lookupGuitarVoicing("C")?.frets).toEqual([-1, 3, 2, 0, 1, 0])
  })

  it("falls back to the root chord for an unknown slash bass", () => {
    expect(lookupGuitarVoicing("G/B")?.frets).toEqual(
      lookupGuitarVoicing("G")?.frets,
    )
  })

  it("falls back to a barre shape", () => {
    expect(lookupGuitarVoicing("F#")?.barre).toBeDefined()
  })
})
