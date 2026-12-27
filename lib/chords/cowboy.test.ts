import { describe, expect, it } from "vitest"
import {
  simplifyCowboyChord,
  simplifyCowboyLine,
} from "@/lib/chords/cowboy"

describe("simplifyCowboyChord", () => {
  it("strips extensions and slash bass while keeping simple 7ths", () => {
    expect(simplifyCowboyChord("Am7")).toBe("Am")
    expect(simplifyCowboyChord("Fmaj7")).toBe("F")
    expect(simplifyCowboyChord("G/B")).toBe("G")
    expect(simplifyCowboyChord("G7")).toBe("G7")
    expect(simplifyCowboyChord("C9")).toBe("C")
    expect(simplifyCowboyChord("C13")).toBe("C")
    expect(simplifyCowboyChord("Csus4")).toBe("C")
    expect(simplifyCowboyChord("Cadd9")).toBe("C")
    expect(simplifyCowboyChord("Cdim")).toBe("Cdim")
    expect(simplifyCowboyChord("Caug")).toBe("Caug")
    expect(simplifyCowboyChord("C5")).toBe("C5")
    expect(simplifyCowboyChord("N.C.")).toBe("N.C.")
  })

  it("reads M7, ma7, and Δ7 as major sevenths", () => {
    expect(simplifyCowboyChord("CM7")).toBe("C")
    expect(simplifyCowboyChord("Cma7")).toBe("C")
    expect(simplifyCowboyChord("CΔ7")).toBe("C")
    expect(simplifyCowboyChord("Cmin7")).toBe("Cm")
    expect(simplifyCowboyChord("CMin7")).toBe("Cm")
    expect(simplifyCowboyChord("Cmi7")).toBe("Cm")
    expect(simplifyCowboyChord("CMi7")).toBe("Cm")
  })
})

describe("simplifyCowboyLine", () => {
  it("keeps chord start columns when names get shorter", () => {
    expect(simplifyCowboyLine("C                 G/B       Am7")).toBe(
      "C                 G         Am",
    )
  })

  it("leaves lyric lines alone", () => {
    expect(simplifyCowboyLine("Chord alignment over lyrics")).toBe(
      "Chord alignment over lyrics",
    )
  })
})

describe("simplifyCowboyLine with parentheses", () => {
  it("simplifies chords inside a parenthesized aside", () => {
    expect(simplifyCowboyLine("Gbmaj7 (Fm7 Ebm7)")).toBe("Gb     (Fm  Ebm)")
    expect(simplifyCowboyLine("(Fm7 Ebm7)")).toBe("(Fm  Ebm)")
  })
})
