import { describe, expect, it } from "vitest";
import {
  ALL_SONGS_TREE_ID,
  defaultTreeOpen,
  parseTreeOpenState,
  treeIsOpen,
} from "@/lib/library/tree-state";

describe("tree open state", () => {
  it("keeps All Songs and Favorites closed by default", () => {
    expect(defaultTreeOpen(ALL_SONGS_TREE_ID)).toBe(false);
    expect(defaultTreeOpen("favorites")).toBe(false);
    expect(defaultTreeOpen("family-singalong")).toBe(true);
    expect(defaultTreeOpen("unpublished")).toBe(true);
  });

  it("reads a saved open map and ignores bad values", () => {
    expect(
      parseTreeOpenState({
        all: true,
        favorites: "yes",
        "family-singalong": false,
      }),
    ).toEqual({
      all: true,
      "family-singalong": false,
    });
  });

  it("uses the saved value when present", () => {
    expect(treeIsOpen({ "family-singalong": false }, "family-singalong")).toBe(
      false,
    );
    expect(treeIsOpen({}, "family-singalong")).toBe(true);
  });
});
