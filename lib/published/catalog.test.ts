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
} from "@/lib/published/song-publish";
import { withProjectListenLinks } from "@/lib/published/listen-links";
import { readPublishedSongs } from "@/lib/published/files";
import { unpublishedSongs } from "@/lib/editor/pending";
import { songFromCatalog } from "@/lib/editor/hydrate";
import type { Catalog } from "@/lib/editor/types";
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

  it("ignores regenerated section ids", () => {
    const published = songForPublish(song);
    const local = {
      ...song,
      sections: song.sections.map((section) => ({
        ...section,
        id: "section-local",
      })),
      originalSections: song.originalSections.map((section) => ({
        ...section,
        id: "section-local",
      })),
    };
    const republished = {
      ...published,
      sections: published.sections.map((section) => ({
        ...section,
        id: "section-published",
      })),
      originalSections: published.originalSections.map((section) => ({
        ...section,
        id: "section-published",
      })),
    };
    expect(hasPublishableChanges(local, republished)).toBe(false);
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

  it("hydrates catalog reads with stable section ids", async () => {
    const first = await readPublishedSongs();
    const second = await readPublishedSongs();
    const song = first.find((item) => item.id === "nine-to-five");
    const again = second.find((item) => item.id === "nine-to-five");
    expect(song?.sections.map((section) => section.id)).toEqual(
      again?.sections.map((section) => section.id),
    );
    expect(song?.sections[0]?.id).toBe("nine-to-five-s-0");
    const catalog: Catalog = {
      collections: [],
      songs: [
        {
          id: "nine-to-five",
          title: song!.title,
          artist: song!.artist,
          collectionIds: song!.collectionIds,
          key: song!.originalKey,
          timeSignature: song!.timeSignature,
          bpm: song!.bpm,
          sourceLabel: song!.sourceLabel,
          sourceUrl: song!.sourceUrl,
          youtubeUrl: song!.youtubeUrl,
          appleMusicUrl: song!.appleMusicUrl,
          spotifyUrl: song!.spotifyUrl,
          sections: song!.originalSections.map((section) => ({
            label: section.label,
            lines: section.lines,
          })),
        },
      ],
    };
    expect(
      unpublishedSongs([songFromCatalog(catalog.songs[0]!)], catalog),
    ).toEqual([]);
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
