import { describe, expect, it } from "vitest";
import {
  publishedListHref,
  resolvedSongbookId,
} from "@/lib/published/list-params";

describe("publishedListHref", () => {
  it("keeps search and songbook in the query string", () => {
    expect(publishedListHref("  biscuits  ", "potluck")).toBe(
      "/?q=biscuits&book=potluck",
    );
    expect(publishedListHref("", "")).toBe("/");
  });
});

describe("resolvedSongbookId", () => {
  it("drops an unknown songbook id", () => {
    expect(resolvedSongbookId("potluck", ["family-singalong", "potluck"])).toBe(
      "potluck",
    );
    expect(resolvedSongbookId("missing", ["potluck"])).toBe("");
  });
});
