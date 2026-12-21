import { describe, expect, it } from "vitest";
import type { BundledSong } from "@/lib/import/types";
import { mergeBundledSongs } from "@/lib/library/bundled";
import { createSeedLibrary } from "@/lib/library/seed";

const bundled: BundledSong = {
  id: "imported-tune",
  title: "Imported Tune",
  artist: "Sample chart",
  collectionIds: ["family-singalong"],
  key: "C",
  timeSignature: "4/4",
  bpm: "90",
  sourceLabel: "Local file",
  sourceUrl: "",
  sections: [{ label: "[Verse]", lines: ["C", "A new line"] }],
};

describe("mergeBundledSongs", () => {
  it("inserts a bundled song whose id is new", () => {
    const library = createSeedLibrary();
    const merged = mergeBundledSongs(library, [bundled]);
    expect(merged.songs.some((song) => song.id === "imported-tune")).toBe(true);
    expect(merged.songs).toHaveLength(library.songs.length + 1);
  });

  it("leaves an existing local song alone", () => {
    const library = createSeedLibrary();
    const edited = {
      ...library,
      songs: library.songs.map((song) =>
        song.id === "nine-to-five"
          ? { ...song, title: "Edited locally" }
          : song,
      ),
    };
    const merged = mergeBundledSongs(edited, [
      {
        ...bundled,
        id: "nine-to-five",
        title: "From the project file",
      },
    ]);
    expect(merged.songs.find((song) => song.id === "nine-to-five")?.title).toBe(
      "Edited locally",
    );
    expect(merged.songs).toHaveLength(edited.songs.length);
  });
});

describe("mergeBundledSongs listen link backfill", () => {
  const linked: BundledSong = {
    ...bundled,
    id: "nine-to-five",
    youtubeUrl: "https://www.youtube.com/watch?v=project",
    appleMusicUrl: "https://music.apple.com/us/album/project",
    spotifyUrl: "https://open.spotify.com/track/project",
  };

  function withLinks(
    library: ReturnType<typeof createSeedLibrary>,
    links: Partial<Record<"youtubeUrl" | "appleMusicUrl" | "spotifyUrl", string>>,
  ) {
    return {
      ...library,
      songs: library.songs.map((song) =>
        song.id === "nine-to-five" ? { ...song, ...links } : song,
      ),
    };
  }

  it("fills blank listen links on an existing saved song from the project", () => {
    const saved = withLinks(createSeedLibrary(), {
      youtubeUrl: "",
      appleMusicUrl: "",
      spotifyUrl: "",
    });
    const merged = mergeBundledSongs(saved, [linked]);
    const song = merged.songs.find((item) => item.id === "nine-to-five");
    expect(song?.youtubeUrl).toBe(linked.youtubeUrl);
    expect(song?.appleMusicUrl).toBe(linked.appleMusicUrl);
    expect(song?.spotifyUrl).toBe(linked.spotifyUrl);
    expect(merged).not.toBe(saved);
    expect(merged.songs).toHaveLength(saved.songs.length);
  });

  it("fills blank links from extra link sources such as seed songs", () => {
    const saved = withLinks(createSeedLibrary(), {
      youtubeUrl: "",
      appleMusicUrl: "",
      spotifyUrl: "",
    });
    const merged = mergeBundledSongs(saved, [], [linked]);
    const song = merged.songs.find((item) => item.id === "nine-to-five");
    expect(song?.youtubeUrl).toBe(linked.youtubeUrl);
    expect(song?.spotifyUrl).toBe(linked.spotifyUrl);
  });

  it("keeps non-empty custom links and only fills the blank ones", () => {
    const custom = "https://www.youtube.com/watch?v=custom";
    const saved = withLinks(createSeedLibrary(), {
      youtubeUrl: custom,
      appleMusicUrl: "",
      spotifyUrl: "https://open.spotify.com/track/custom",
    });
    const merged = mergeBundledSongs(saved, [linked]);
    const song = merged.songs.find((item) => item.id === "nine-to-five");
    expect(song?.youtubeUrl).toBe(custom);
    expect(song?.appleMusicUrl).toBe(linked.appleMusicUrl);
    expect(song?.spotifyUrl).toBe("https://open.spotify.com/track/custom");
  });

  it("returns the same library when nothing needs adding or filling", () => {
    const saved = withLinks(createSeedLibrary(), {
      youtubeUrl: "https://www.youtube.com/watch?v=custom",
      appleMusicUrl: "https://music.apple.com/us/album/custom",
      spotifyUrl: "https://open.spotify.com/track/custom",
    });
    const nineOnly = {
      ...saved,
      songs: saved.songs.filter((song) => song.id === "nine-to-five"),
    };
    expect(mergeBundledSongs(nineOnly, [linked])).toBe(nineOnly);
  });
});
