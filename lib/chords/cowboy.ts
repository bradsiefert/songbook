import {
  isChordLine,
  isSpecialChordToken,
  parseChord,
  tokenizeLine,
} from "@/lib/chords/parse"

function chordRoot(parsed: NonNullable<ReturnType<typeof parseChord>>): string {
  return `${parsed.root}${parsed.rootAccidental}`
}

function isMinorQuality(quality: string): boolean {
  if (/^maj/i.test(quality) || quality.startsWith("M") || quality.startsWith("Δ")) {
    return false
  }
  return /^(?:m(?!aj)|min|mi|-)/i.test(quality)
}

function keepAlteredQuality(quality: string): boolean {
  return /dim|aug|°|ø|\+|^(?:5)$/i.test(quality)
}

function keepDominantSeventh(quality: string, minor: boolean): boolean {
  if (minor || /maj7|maj9|maj11|maj13/i.test(quality)) {
    return false
  }
  return /(?:^|[^0-9])7/.test(quality) || quality === "7" || /^7/.test(quality)
}

export function simplifyCowboyChord(token: string): string {
  if (!token || isSpecialChordToken(token)) {
    return token
  }

  const parsed = parseChord(token)
  if (!parsed) {
    return token
  }

  const root = chordRoot(parsed)
  const quality = parsed.quality
  const minor = isMinorQuality(quality)

  if (keepAlteredQuality(quality)) {
    return `${root}${quality}`
  }
  if (keepDominantSeventh(quality, minor)) {
    return `${root}7`
  }
  return minor ? `${root}m` : root
}

export function simplifyCowboyLine(line: string): string {
  if (!isChordLine(line)) {
    return line
  }

  const tokens = tokenizeLine(line)
  if (tokens.length === 0) {
    return line
  }

  let result = ""
  for (const token of tokens) {
    const simplified = simplifyCowboyChord(token.text)
    if (result.length < token.start) {
      result += " ".repeat(token.start - result.length)
    } else if (
      result.length >= token.start &&
      result.length > 0 &&
      !result.endsWith(" ")
    ) {
      result += " "
    }
    result += simplified
  }

  return result
}

export function simplifyCowboyLines(lines: string[]): string[] {
  return lines.map((line) =>
    isChordLine(line) ? simplifyCowboyLine(line) : line,
  )
}
