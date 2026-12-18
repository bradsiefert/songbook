export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString()
    }
    return null
  } catch {
    return null
  }
}
