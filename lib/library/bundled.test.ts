import { describe, expect, it } from "vitest";
import type { BundledSong } from "@/lib/import/types";
import {
  findBundledSong,
  mergeBundledSongs,
  reloadBundledSong,
} from "@/lib/library/bundled";
import { songFromBundled } from "@/lib/import/to-song";
import { FAVORITES_COLLECTION_ID } from "@/lib/library/seed";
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
    expect(merged.bundledFingerprints?.["imported-tune"]).toBeTruthy();
  });

  it("refreshes an unstamped stored song when the project chart changed", () => {
    const library = createSeedLibrary();
    const stale = {
      ...library,
      songs: library.songs.map((song) =>
        song.id === "nine-to-five"
          ? {
              ...song,
              originalSections: [
                { id: "section-stale", label: "[Verse]", lines: ["old"] },
              ],
              sections: [
                { id: "section-stale", label: "[Verse]", lines: ["old"] },
              ],
            }
          : song,
      ),
    };
    const project: BundledSong = {
      ...bundled,
      id: "nine-to-five",
      title: "From the project file",
      sections: [{ label: "[Verse]", lines: ["C        G", "Longer line"] }],
    };
    const merged = mergeBundledSongs(stale, [project]);
    const song = merged.songs.find((item) => item.id === "nine-to-five");
    expect(song?.title).toBe("From the project file");
    expect(song?.originalSections[0]?.lines).toEqual([
      "C        G",
      "Longer line",
    ]);
    expect(merged.songs).toHaveLength(stale.songs.length);
  });

  it("keeps a local edit when the project file has not changed", () => {
    const project: BundledSong = {
      ...bundled,
      id: "nine-to-five",
      title: "From the project file",
    };
    const synced = mergeBundledSongs(createSeedLibrary(), [project]);
    const edited = {
      ...synced,
      songs: synced.songs.map((song) =>
        song.id === "nine-to-five"
          ? { ...song, title: "Edited locally" }
          : song,
      ),
    };
    const merged = mergeBundledSongs(edited, [project]);
    expect(merged.songs.find((song) => song.id === "nine-to-five")?.title).toBe(
      "Edited locally",
    );
    expect(merged).toBe(edited);
  });

  it("refreshes a stamped song when the project file changes", () => {
    const original: BundledSong = {
      ...bundled,
      id: "nine-to-five",
      title: "Original project title",
    };
    const synced = mergeBundledSongs(createSeedLibrary(), [original]);
    const updated: BundledSong = {
      ...original,
      title: "Revised project title",
      sections: [{ label: "[Verse]", lines: ["D", "Updated line"] }],
    };
    const merged = mergeBundledSongs(synced, [updated]);
    const song = merged.songs.find((item) => item.id === "nine-to-five");
    expect(song?.title).toBe("Revised project title");
    expect(song?.originalSections[0]?.lines).toEqual(["D", "Updated line"]);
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

  function libraryFromLinked(
    links: Partial<
      Record<"youtubeUrl" | "appleMusicUrl" | "spotifyUrl", string>
    >,
  ) {
    const song = { ...songFromBundled(linked), ...links };
    return {
      ...createSeedLibrary(),
      songs: [song],
      selectedSongId: song.id,
    };
  }

  it("fills blank listen links on an existing saved song from the project", () => {
    const saved = libraryFromLinked({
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
    const saved = libraryFromLinked({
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
    const saved = libraryFromLinked({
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
    const saved = libraryFromLinked({
      youtubeUrl: "https://www.youtube.com/watch?v=custom",
      appleMusicUrl: "https://music.apple.com/us/album/custom",
      spotifyUrl: "https://open.spotify.com/track/custom",
    });
    const stamped = mergeBundledSongs(saved, [linked]);
    expect(mergeBundledSongs(stamped, [linked])).toBe(stamped);
  });
});

describe("reloadBundledSong", () => {
  const updated: BundledSong = {
    ...bundled,
    id: "nine-to-five",
    title: "Nine to Five (Revised)",
    artist: "Dolly Parton",
    key: "D",
    bpm: "108",
    collectionIds: ["family-singalong"],
    youtubeUrl: "https://www.youtube.com/watch?v=revised",
    sections: [
      { label: "[Verse]", lines: ["D        A", "Updated chord line"] },
      { label: "[Chorus]", lines: ["G", "Updated chorus"] },
    ],
  };

  function staleLibrary() {
    const library = createSeedLibrary();
    return {
      ...library,
      songs: library.songs.map((song) =>
        song.id === "nine-to-five"
          ? {
              ...song,
              title: "Stale title",
              key: "Eb",
              originalKey: "E",
              transposeOffset: -1,
              capo: 2,
              sections: [
                { id: "section-stale", label: "[Verse]", lines: ["old"] },
              ],
              originalSections: [
                { id: "section-stale", label: "[Verse]", lines: ["old"] },
              ],
            }
          : song,
      ),
    };
  }

  it("overwrites the stale stored copy with the project file", () => {
    const library = staleLibrary();
    const reloaded = reloadBundledSong(library, "nine-to-five", [updated]);
    const song = reloaded.songs.find((item) => item.id === "nine-to-five");
    const fresh = songFromBundled(updated);
    expect(song).toBeDefined();
    expect(song?.id).toBe("nine-to-five");
    expect(song?.title).toBe(updated.title);
    expect(song?.artist).toBe(updated.artist);
    expect(song?.key).toBe("D");
    expect(song?.originalKey).toBe("D");
    expect(song?.bpm).toBe("108");
    expect(song?.transposeOffset).toBe(0);
    expect(song?.capo).toBe(0);
    expect(song?.youtubeUrl).toBe(updated.youtubeUrl);
    expect(
      song?.sections.map(({ label, lines }) => ({ label, lines })),
    ).toEqual(fresh.sections.map(({ label, lines }) => ({ label, lines })));
    expect(song?.originalSections.map((section) => section.lines)).toEqual(
      fresh.originalSections.map((section) => section.lines),
    );
    expect(song?.collectionIds).toEqual(["family-singalong"]);
  });

  it("keeps every other song and the song order unchanged", () => {
    const library = staleLibrary();
    const reloaded = reloadBundledSong(library, "nine-to-five", [updated]);
    expect(reloaded.songs.map((song) => song.id)).toEqual(
      library.songs.map((song) => song.id),
    );
    for (const song of library.songs) {
      if (song.id !== "nine-to-five") {
        expect(reloaded.songs.find((item) => item.id === song.id)).toBe(song);
      }
    }
    expect(reloaded.selectedSongId).toBe(library.selectedSongId);
    expect(reloaded.collections).toBe(library.collections);
  });

  it("keeps a favorite set in this browser", () => {
    const library = staleLibrary();
    const favorited = {
      ...library,
      songs: library.songs.map((song) =>
        song.id === "nine-to-five"
          ? {
              ...song,
              collectionIds: [...song.collectionIds, FAVORITES_COLLECTION_ID],
            }
          : song,
      ),
    };
    const song = reloadBundledSong(favorited, "nine-to-five", [
      updated,
    ]).songs.find((item) => item.id === "nine-to-five");
    expect(song?.collectionIds).toEqual([
      "family-singalong",
      FAVORITES_COLLECTION_ID,
    ]);
  });

  it("is a no-op when the song is not bundled", () => {
    const library = staleLibrary();
    expect(reloadBundledSong(library, "nine-to-five", [bundled])).toBe(library);
    expect(reloadBundledSong(library, "not-a-song", [updated])).toBe(library);
  });

  it("finds bundled songs by id", () => {
    expect(findBundledSong("nine-to-five", [updated])).toBe(updated);
    expect(findBundledSong("missing", [updated])).toBeUndefined();
    expect(findBundledSong(null, [updated])).toBeUndefined();
  });
});
