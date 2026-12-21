import { describe, expect, it } from "vitest";
import { applyPublishedKey } from "@/lib/published/catalog";
import {
  hasPublishableChanges,
  songForPublish,
  withProjectListenLinks,
} from "@/lib/published/song-publish";
import type { Song } from "@/lib/library/types";

const song: Song = {
  id: "nine-to-five",
  title: "9 to 5",
  artist: "Dolly Parton",
  collectionIds: ["family-singalong"],
  key: "G",
  originalKey: "F#",
  timeSignature: "4/4",
  bpm: "",
  sourceLabel: "",
  sourceUrl: "",
  youtubeUrl: "https://www.youtube.com/watch?v=example",
  appleMusicUrl: "",
  spotifyUrl: "",
  cowboyChords: true,
  capo: 2,
  sections: [{ id: "verse", label: "[Verse]", lines: ["G", "Line"] }],
  originalSections: [{ id: "verse", label: "[Verse]", lines: ["F#", "Line"] }],
  transposeOffset: 1,
};

describe("published catalog helpers", () => {
  it("stores the original chart when publishing", () => {
    const published = songForPublish(song);
    expect(published.key).toBe("F#");
    expect(published.transposeOffset).toBe(0);
    expect(published.sections[0]?.lines[0]).toBe("F#");
    expect(published.cowboyChords).toBe(false);
    expect(published.capo).toBe(0);
    expect(published.youtubeUrl).toBe(
      "https://www.youtube.com/watch?v=example",
    );
  });

  it("fills empty listen links from project songs", () => {
    const filled = withProjectListenLinks({
      ...song,
      youtubeUrl: "",
      appleMusicUrl: "",
      spotifyUrl: "",
    });
    expect(filled.youtubeUrl).toBe(
      "https://www.youtube.com/watch?v=d_vPJjqWxZM",
    );
    expect(filled.spotifyUrl).toContain("open.spotify.com");
  });

  it("keeps published listen links when they are already set", () => {
    const filled = withProjectListenLinks(song);
    expect(filled.youtubeUrl).toBe("https://www.youtube.com/watch?v=example");
  });

  it("applies the current published key", () => {
    const next = applyPublishedKey(songForPublish(song), {
      key: "G",
      transposeOffset: 1,
    });
    expect(next.key).toBe("G");
    expect(next.sections[0]?.lines[0]).toBe("G");
  });

  it("treats unpublished songs as publishable", () => {
    expect(hasPublishableChanges(song, null)).toBe(true);
  });

  it("ignores transpose-only differences", () => {
    const published = songForPublish(song);
    expect(hasPublishableChanges(song, published)).toBe(false);
  });

  it("detects chart content changes", () => {
    const published = songForPublish(song);
    const edited = {
      ...song,
      originalSections: [
        { id: "verse", label: "[Verse]", lines: ["F#", "Changed"] },
      ],
      sections: [{ id: "verse", label: "[Verse]", lines: ["G", "Changed"] }],
    };
    expect(hasPublishableChanges(edited, published)).toBe(true);
  });
});
