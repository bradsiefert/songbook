export function sourceLabelFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (
      host === "ultimate-guitar.com" ||
      host.endsWith(".ultimate-guitar.com")
    ) {
      return "Ultimate Guitar";
    }
    if (host === "chordify.net" || host.endsWith(".chordify.net")) {
      return "Chordify";
    }
    return host;
  } catch {
    return "";
  }
}

export function sourceLabelFromFilename(filename: string): string {
  const base = filename
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return base || filename;
}

export function titleFromFilename(filename: string): string {
  return sourceLabelFromFilename(filename);
}
