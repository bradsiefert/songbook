import fontkit from "@pdf-lib/fontkit"
import {
  PDFDocument,
  PDFString,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib"
import {
  ARTIST_BASELINE,
  ARTIST_SIZE,
  BODY_SIZE,
  CONTENT_RIGHT,
  FOOTER_BASELINE,
  FOOTER_LEFT,
  FOOTER_SIZE,
  LABEL_SIZE,
  MARGIN_LEFT,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  SECTION_LABEL_BASELINE_OFFSET,
  SECTION_LABEL_RIGHT,
  TITLE_BASELINE,
  TITLE_SIZE,
  footerLeftText,
  footerSourceText,
  paginateChart,
  paperMonoWidth,
} from "@/lib/chart/layout"
import type { Song } from "@/lib/library/types"
import { safeHttpUrl } from "@/lib/pdf/safe-url"

export type ChartFontBytes = {
  interRegular: ArrayBuffer | Uint8Array
  interSemiBold: ArrayBuffer | Uint8Array
  paperMono: ArrayBuffer | Uint8Array
}

function toUint8Array(bytes: ArrayBuffer | Uint8Array): Uint8Array {
  return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
}

function addUriLink(
  page: PDFPage,
  rect: [number, number, number, number],
  url: string,
): void {
  const annot = page.doc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: rect,
    Border: [0, 0, 0],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(url),
    },
  })
  page.node.addAnnot(page.doc.context.register(annot))
}

function drawFooter(
  page: PDFPage,
  song: Song,
  paperMono: PDFFont,
): void {
  const left = footerLeftText(song.timeSignature, song.bpm, song.key)
  const source = footerSourceText(song.sourceLabel)
  const sourceWidth = paperMono.widthOfTextAtSize(source, FOOTER_SIZE)
  const sourceX = CONTENT_RIGHT - sourceWidth

  page.drawText(left, {
    x: FOOTER_LEFT,
    y: FOOTER_BASELINE,
    size: FOOTER_SIZE,
    font: paperMono,
    color: rgb(0, 0, 0),
  })

  page.drawText(source, {
    x: sourceX,
    y: FOOTER_BASELINE,
    size: FOOTER_SIZE,
    font: paperMono,
    color: rgb(0, 0, 0),
  })

  const href = safeHttpUrl(song.sourceUrl)
  if (href && song.sourceLabel) {
    addUriLink(
      page,
      [sourceX, FOOTER_BASELINE - 2, CONTENT_RIGHT, FOOTER_BASELINE + 9],
      href,
    )
  }
}

export async function exportSongPdf(
  song: Song,
  fonts: ChartFontBytes,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  pdfDoc.registerFontkit(fontkit as Parameters<PDFDocument["registerFontkit"]>[0])
  pdfDoc.setTitle(song.title)
  pdfDoc.setAuthor(song.artist)
  pdfDoc.setCreator("Brad OS Song Library")

  const interRegular = await pdfDoc.embedFont(toUint8Array(fonts.interRegular), {
    subset: true,
  })
  const interSemiBold = await pdfDoc.embedFont(toUint8Array(fonts.interSemiBold), {
    subset: true,
  })
  const paperMono = await pdfDoc.embedFont(toUint8Array(fonts.paperMono), {
    subset: true,
  })

  const pages = paginateChart(song.sections)

  for (const laidOut of pages) {
    const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])

    if (laidOut.showHeader) {
      page.drawText(song.title, {
        x: MARGIN_LEFT,
        y: TITLE_BASELINE,
        size: TITLE_SIZE,
        font: interSemiBold,
        color: rgb(0, 0, 0),
      })
      page.drawText(song.artist, {
        x: MARGIN_LEFT,
        y: ARTIST_BASELINE,
        size: ARTIST_SIZE,
        font: interRegular,
        color: rgb(0, 0, 0),
      })
    }

    for (const line of laidOut.lines) {
      if (line.sectionLabel) {
        const labelWidth = paperMonoWidth(line.sectionLabel, LABEL_SIZE)
        page.drawText(line.sectionLabel, {
          x: SECTION_LABEL_RIGHT - labelWidth,
          y: line.baseline + SECTION_LABEL_BASELINE_OFFSET,
          size: LABEL_SIZE,
          font: paperMono,
          color: rgb(0, 0, 0),
        })
      }

      if (line.text) {
        page.drawText(line.text, {
          x: MARGIN_LEFT,
          y: laidOut.showHeader ? line.baseline : line.baseline,
          size: BODY_SIZE,
          font: paperMono,
          color: rgb(0, 0, 0),
        })
      }
    }

    drawFooter(page, song, paperMono)
  }

  return pdfDoc.save()
}

export async function loadBrowserChartFonts(): Promise<ChartFontBytes> {
  const [interRegular, interSemiBold, paperMono] = await Promise.all([
    fetch("/fonts/Inter-Regular.ttf").then((response) => response.arrayBuffer()),
    fetch("/fonts/Inter-SemiBold.ttf").then((response) => response.arrayBuffer()),
    fetch("/fonts/PaperMono-Regular.ttf").then((response) =>
      response.arrayBuffer(),
    ),
  ])

  return { interRegular, interSemiBold, paperMono }
}

export function downloadPdf(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: "application/pdf",
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
