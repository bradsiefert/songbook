import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) {
    return null;
  }
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return null;
    }
    const octet = Number(part);
    if (octet > 255) {
      return null;
    }
    value = (value << 8) + octet;
  }
  return value >>> 0;
}

function inCidr(ip: number, base: string, bits: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) {
    return false;
  }
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ip & mask) === (baseInt & mask);
}

export function isBlockedIp(address: string): boolean {
  const ip = address
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "");
  if (ip.startsWith("::ffff:")) {
    return isBlockedIp(ip.slice(7));
  }

  if (isIP(ip) === 4) {
    const value = ipv4ToInt(ip);
    if (value === null) {
      return true;
    }
    return (
      inCidr(value, "0.0.0.0", 8) ||
      inCidr(value, "10.0.0.0", 8) ||
      inCidr(value, "100.64.0.0", 10) ||
      inCidr(value, "127.0.0.0", 8) ||
      inCidr(value, "169.254.0.0", 16) ||
      inCidr(value, "172.16.0.0", 12) ||
      inCidr(value, "192.0.0.0", 24) ||
      inCidr(value, "192.168.0.0", 16) ||
      inCidr(value, "198.18.0.0", 15) ||
      inCidr(value, "224.0.0.0", 4) ||
      inCidr(value, "240.0.0.0", 4)
    );
  }

  if (isIP(ip) === 6) {
    return (
      ip === "::" ||
      ip === "::1" ||
      ip.startsWith("fc") ||
      ip.startsWith("fd") ||
      ip.startsWith("fe80:") ||
      ip.startsWith("ff")
    );
  }

  return true;
}

export function parseImportUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a full http or https URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https URLs can be imported.");
  }
  if (url.username || url.password) {
    throw new Error("URLs with credentials cannot be imported.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    BLOCKED_HOSTS.has(host) ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("That address cannot be imported.");
  }
  if (isIP(host) && isBlockedIp(host)) {
    throw new Error("That address cannot be imported.");
  }
  return url;
}
