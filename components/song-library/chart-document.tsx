"use client"

import {
  ARTIST_SIZE,
  BODY_SIZE,
  FIRST_LINE_BASELINE,
  LABEL_SIZE,
  PAGE_HEIGHT,
  TITLE_SIZE,
  footerLeftText,
  footerSourceText,
  paginateChart,
} from "@/lib/chart/layout"
import type { Song } from "@/lib/library/types"
import { safeHttpUrl } from "@/lib/pdf/safe-url"

const PAPER_MONO_ASCENT = 0.955

function baselineToTop(baseline: number, size: number): string {
  return `${PAGE_HEIGHT - baseline - size * PAPER_MONO_ASCENT}pt`
}

export function ChartDocument({
  song,
  zoom,
}: {
  song: Song
  zoom: number
}) {
  const pages = paginateChart(song.sections)
  const sourceHref = safeHttpUrl(song.sourceUrl)
  const sourceText = footerSourceText(song.sourceLabel)

  return (
    <div className="chart-stage">
      {pages.map((page) => (
        <div
          key={page.pageIndex}
          className="origin-top"
          style={{
            width: `calc(612pt * ${zoom})`,
            height: `calc(792pt * ${zoom})`,
          }}
        >
          <article
            className="chart-page"
            style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
          >
            {page.showHeader ? (
              <>
                <h1 className="chart-title">{song.title}</h1>
                <p className="chart-artist">{song.artist}</p>
              </>
            ) : null}

            {page.lines.map((line, index) => (
              <div key={`${page.pageIndex}-${index}`}>
                {line.sectionLabel ? (
                  <p
                    className="chart-section-label"
                    style={{
                      top: baselineToTop(
                        line.baseline + 2.51,
                        LABEL_SIZE,
                      ),
                    }}
                  >
                    {line.sectionLabel}
                  </p>
                ) : null}
                <p
                  className="chart-line"
                  style={{
                    top: baselineToTop(line.baseline, BODY_SIZE),
                    fontSize: `${BODY_SIZE}pt`,
                  }}
                >
                  {line.text || " "}
                </p>
              </div>
            ))}

            <footer className="chart-footer">
              <span>
                {footerLeftText(song.timeSignature, song.bpm, song.key)}
              </span>
              {sourceHref && song.sourceLabel ? (
                <a href={sourceHref} target="_blank" rel="noreferrer">
                  {sourceText}
                </a>
              ) : (
                <span>{sourceText}</span>
              )}
            </footer>
          </article>
        </div>
      ))}
    </div>
  )
}

export { ARTIST_SIZE, FIRST_LINE_BASELINE, TITLE_SIZE }
