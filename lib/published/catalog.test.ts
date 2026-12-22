import { describe, expect, it } from "vitest";
import {
  readPublishedSongList,
  readPublishedSongView,
} from "@/lib/published/catalog";
import { bundledSongFromChart, songFileName } from "@/lib/published/files";
import { hydratePublicSong } from "@/lib/published/public-song";
import {
  clonePublicSong,
  hasPublishableChanges,
  publishedSongSummary,
  songForPublish,
  withProjectListenLinks,
} from "@/lib/published/song-publish";
import type { Song } from "@/lib/library/types";

const song: Song = {
  id: "nine-to-five",
  title: "9 to 5",
  artist: "Dolly Parton",
  collectionIds: ["family-singalong", "favorites"],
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

  it("writes a project song file from the original chart", () => {
    const bundled = bundledSongFromChart(song);
    expect(bundled.key).toBe("F#");
    expect(bundled.collectionIds).toEqual(["family-singalong"]);
    expect(bundled.sections[0]).toEqual({
      label: "[Verse]",
      lines: ["F#", "Line"],
    });
    expect(songFileName(bundled.id)).toBe("nine-to-five.json");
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

  it("omits chart sections from list summaries", () => {
    const summary = publishedSongSummary(song);
    expect(summary).toEqual({
      id: "nine-to-five",
      title: "9 to 5",
      artist: "Dolly Parton",
      collectionIds: ["family-singalong", "favorites"],
      key: "G",
    });
    expect("sections" in summary).toBe(false);
    expect("originalSections" in summary).toBe(false);
  });

  it("drops originalSections from the public song payload", () => {
    const published = clonePublicSong(song);
    expect(published.sections[0]?.lines[0]).toBe("G");
    expect(published.originalSections).toEqual([]);
    expect(hydratePublicSong(published).originalSections[0]?.lines[0]).toBe(
      "G",
    );
  });
});

describe("published catalog readers", () => {
  it("serves a slim song list without chart sections", async () => {
    const list = await readPublishedSongList();
    expect(list.songs.length).toBeGreaterThan(0);
    expect(list.songs.every((item) => !("sections" in item))).toBe(true);
    expect(list.songs[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        title: expect.any(String),
        artist: expect.any(String),
        collectionIds: expect.any(Array),
        key: expect.any(String),
      }),
    );
  });

  it("serves one song and neighbor titles", async () => {
    const view = await readPublishedSongView("nine-to-five");
    expect(view?.song.id).toBe("nine-to-five");
    expect(view?.song.sections.length).toBeGreaterThan(0);
    expect(view?.song.originalSections).toEqual([]);
    expect(view?.neighbors.some((item) => item.id === "nine-to-five")).toBe(
      true,
    );
    expect(view?.neighbors[0]).toEqual({
      id: expect.any(String),
      title: expect.any(String),
    });
  });
});
