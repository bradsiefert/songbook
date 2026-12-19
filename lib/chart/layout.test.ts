import { describe, expect, it } from "vitest"
import { chartSourceText, paginateChart } from "@/lib/chart/layout"

describe("paginateChart", () => {
  it("maps editable lines back to sections and marks gaps", () => {
    const pages = paginateChart([
      { id: "verse", label: "[Verse]", lines: ["C", "Hello"] },
      { id: "chorus", label: "[Chorus]", lines: ["G"] },
    ])

    expect(pages[0]?.lines).toEqual([
      expect.objectContaining({
        text: "C",
        sectionId: "verse",
        sectionIndex: 0,
        lineIndex: 0,
        isGap: false,
        sectionLabel: "[Verse]",
      }),
      expect.objectContaining({
        text: "Hello",
        sectionId: "verse",
        sectionIndex: 0,
        lineIndex: 1,
        isGap: false,
        sectionLabel: null,
      }),
      expect.objectContaining({
        text: "",
        isGap: true,
        sectionIndex: null,
        lineIndex: null,
      }),
      expect.objectContaining({
        text: "G",
        sectionId: "chorus",
        sectionIndex: 1,
        lineIndex: 0,
        isGap: false,
        sectionLabel: "[Chorus]",
      }),
    ])
  })

  it("still splits a long chart across letter pages", () => {
    const pages = paginateChart(
      Array.from({ length: 20 }, (_, index) => ({
        id: `verse-${index + 1}`,
        label: `[Verse ${index + 1}]`,
        lines: ["C", "Line one", "G", "Line two"],
      })),
    )
    expect(pages.length).toBeGreaterThan(1)
    expect(pages[0]?.showHeader).toBe(true)
    expect(pages[1]?.showHeader).toBe(false)
  })
})

describe("chartSourceText", () => {
  it("keeps the first short source name", () => {
    expect(
      chartSourceText("Hooktheory; GuitarTuna; jerous; Acoustic Binder"),
    ).toBe("Hooktheory")
    expect(
      chartSourceText("Ultimate Guitar. Guitar: tune down 1 step, play G shapes"),
    ).toBe("Ultimate Guitar")
  })

  it("falls back to the source host when the label is empty", () => {
    expect(chartSourceText("#", "https://www.example.com/chart")).toBe(
      "example.com",
    )
  })
})
