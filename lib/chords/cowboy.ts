import {
  isChordLine,
  isMajorMarkedQuality,
  isMinorQuality,
  isSpecialChordToken,
  parseChord,
  tokenizeChordLine,
} from "@/lib/chords/parse"

function chordRoot(parsed: NonNullable<ReturnType<typeof parseChord>>): string {
  return `${parsed.root}${parsed.rootAccidental}`
}

function keepAlteredQuality(quality: string): boolean {
  return /dim|aug|°|ø|\+|^(?:5)$/i.test(quality)
}

function keepDominantSeventh(quality: string, minor: boolean): boolean {
  if (minor || isMajorMarkedQuality(quality)) {
    return false
  }
  return /(?:^|[^0-9])7/.test(quality)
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

  const tokens = tokenizeChordLine(line)
  if (tokens.length === 0) {
    return line
  }

  let result = ""
  for (const token of tokens) {
    const simplified =
      token.prefix + simplifyCowboyChord(token.chord) + token.suffix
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
