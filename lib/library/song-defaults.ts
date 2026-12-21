import type { Song } from "@/lib/library/types"

export const SONG_DETAIL_DEFAULTS = {
  youtubeUrl: "",
  appleMusicUrl: "",
  spotifyUrl: "",
  cowboyChords: false,
  capo: 0,
} as const

export function clampCapo(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0
  }
  return Math.min(11, Math.max(0, Math.round(value)))
}

export function songDetailFields(
  value: Record<string, unknown>,
): Pick<
  Song,
  "youtubeUrl" | "appleMusicUrl" | "spotifyUrl" | "cowboyChords" | "capo"
> {
  return {
    youtubeUrl: typeof value.youtubeUrl === "string" ? value.youtubeUrl : "",
    appleMusicUrl:
      typeof value.appleMusicUrl === "string" ? value.appleMusicUrl : "",
    spotifyUrl: typeof value.spotifyUrl === "string" ? value.spotifyUrl : "",
    cowboyChords: value.cowboyChords === true,
    capo: clampCapo(value.capo),
  }
}
