import { describe, expect, it } from "vitest";
import { isBlockedIp, parseImportUrl } from "@/lib/import/url-guard";

describe("parseImportUrl", () => {
  it("accepts a public https URL", () => {
    expect(
      parseImportUrl("https://tabs.ultimate-guitar.com/tab/song").hostname,
    ).toBe("tabs.ultimate-guitar.com");
  });

  it("rejects private and local addresses", () => {
    expect(() => parseImportUrl("http://127.0.0.1/chart")).toThrow(
      /cannot be imported/,
    );
    expect(() => parseImportUrl("http://localhost/chart")).toThrow(
      /cannot be imported/,
    );
    expect(() => parseImportUrl("http://192.168.1.10/chart")).toThrow(
      /cannot be imported/,
    );
    expect(() => parseImportUrl("file:///tmp/chart.html")).toThrow(
      /http and https/,
    );
  });
});

describe("isBlockedIp", () => {
  it("blocks loopback, link-local, and metadata ranges", () => {
    expect(isBlockedIp("127.0.0.1")).toBe(true);
    expect(isBlockedIp("169.254.169.254")).toBe(true);
    expect(isBlockedIp("10.0.0.4")).toBe(true);
    expect(isBlockedIp("::1")).toBe(true);
    expect(isBlockedIp("8.8.8.8")).toBe(false);
  });
});
