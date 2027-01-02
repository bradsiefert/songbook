import { BUNDLED_SONGS } from "@/content/songs";
import type { Song } from "@/lib/library/types";

const PROJECT_LISTEN_LINKS = new Map(
  BUNDLED_SONGS.map((song) => [
    song.id,
    {
      youtubeUrl: song.youtubeUrl ?? "",
      appleMusicUrl: song.appleMusicUrl ?? "",
      spotifyUrl: song.spotifyUrl ?? "",
    },
  ]),
);

export function withProjectListenLinks(song: Song): Song {
  const source = PROJECT_LISTEN_LINKS.get(song.id);
  if (!source) {
    return song;
  }

  return {
    ...song,
    youtubeUrl: song.youtubeUrl || source.youtubeUrl,
    appleMusicUrl: song.appleMusicUrl || source.appleMusicUrl,
    spotifyUrl: song.spotifyUrl || source.spotifyUrl,
  };
}
