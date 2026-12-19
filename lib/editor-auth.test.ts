import { describe, expect, it } from "vitest";
import { editorCookieIsValid, editorSessionToken } from "@/lib/editor-auth";

describe("editor auth", () => {
  it("accepts a cookie signed with the editor password", async () => {
    const previous = process.env.EDITOR_PASSWORD;
    process.env.EDITOR_PASSWORD = "family-secret";
    const token = await editorSessionToken("family-secret");
    await expect(editorCookieIsValid(token)).resolves.toBe(true);
    await expect(editorCookieIsValid("nope")).resolves.toBe(false);
    if (previous === undefined) {
      delete process.env.EDITOR_PASSWORD;
    } else {
      process.env.EDITOR_PASSWORD = previous;
    }
  });
});
