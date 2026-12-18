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
