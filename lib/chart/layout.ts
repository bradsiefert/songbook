export const PAGE_WIDTH = 612
export const PAGE_HEIGHT = 792
export const MARGIN_LEFT = 90
export const MARGIN_RIGHT = 36
export const CONTENT_RIGHT = PAGE_WIDTH - MARGIN_RIGHT
export const TITLE_SIZE = 24
export const ARTIST_SIZE = 12
export const BODY_SIZE = 10
export const LABEL_SIZE = 8
export const META_SIZE = 8
export const LINE_HEIGHT = 14
export const TITLE_BASELINE = 696.6762
export const ARTIST_BASELINE = 675.8381
export const META_BASELINE = 732.2
export const FIRST_LINE_BASELINE = 634
export const CONTINUATION_BASELINE = 720
export const CONTENT_BOTTOM = 48
export const META_LEFT = 90
export const SECTION_LABEL_RIGHT = 68
export const SECTION_LABEL_BASELINE_OFFSET = 2.51

export type LaidOutLine = {
  text: string
  baseline: number
  sectionLabel: string | null
  sectionId: string | null
  sectionIndex: number | null
  lineIndex: number | null
  isGap: boolean
}

export type LaidOutPage = {
  pageIndex: number
  showHeader: boolean
  lines: LaidOutLine[]
}

export type ChartSectionInput = {
  id?: string
  label: string
  lines: string[]
}

export function paginateChart(sections: ChartSectionInput[]): LaidOutPage[] {
  const pages: LaidOutPage[] = []
  let pageIndex = 0
  let baseline = FIRST_LINE_BASELINE
  let current: LaidOutLine[] = []

  const flush = () => {
    pages.push({
      pageIndex,
      showHeader: pageIndex === 0,
      lines: current,
    })
    pageIndex += 1
    current = []
    baseline = CONTINUATION_BASELINE
  }

  const ensureRoom = () => {
    if (baseline < CONTENT_BOTTOM) {
      flush()
    }
  }

  sections.forEach((section, sectionIndex) => {
    const lines = section.lines.length > 0 ? section.lines : [""]
    lines.forEach((line, lineIndex) => {
      ensureRoom()
      current.push({
        text: line,
        baseline,
        sectionLabel: lineIndex === 0 ? section.label : null,
        sectionId: section.id ?? null,
        sectionIndex,
        lineIndex,
        isGap: false,
      })
      baseline -= LINE_HEIGHT
    })

    if (sectionIndex < sections.length - 1) {
      ensureRoom()
      current.push({
        text: "",
        baseline,
        sectionLabel: null,
        sectionId: null,
        sectionIndex: null,
        lineIndex: null,
        isGap: true,
      })
      baseline -= LINE_HEIGHT
    }
  })

  if (current.length > 0 || pages.length === 0) {
    pages.push({
      pageIndex,
      showHeader: pageIndex === 0,
      lines: current,
    })
  }

  return pages
}

export function chartMetaLeftText(
  timeSignature: string,
  bpm: string,
  key: string,
  capoNote = "",
): string {
  const base = `Time Signature: ${timeSignature}      BPM: ${bpm}      Original Key: ${key}`
  return capoNote ? `${base}      ${capoNote}` : base
}

function firstSourceName(sourceLabel: string): string {
  const trimmed = sourceLabel.trim()
  if (!trimmed || trimmed === "#") {
    return ""
  }
  return trimmed.split(/[;.]/)[0]?.trim() ?? ""
}

export function chartSourceText(
  sourceLabel: string,
  sourceUrl = "",
): string {
  const first = firstSourceName(sourceLabel)
  if (first) {
    return first
  }
  if (!sourceUrl) {
    return ""
  }
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "")
  } catch {
    return ""
  }
}
