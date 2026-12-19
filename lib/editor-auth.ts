export const EDITOR_COOKIE = "songbook-editor";

function bufferToHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function editorPassword(): string | null {
  const password = process.env.EDITOR_PASSWORD?.trim();
  return password ? password : null;
}

export function editorAuthRequired(): boolean {
  if (editorPassword()) {
    return true;
  }
  return process.env.NODE_ENV === "production";
}

export async function editorSessionToken(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode("songbook-editor"),
  );
  return bufferToHex(signature);
}

export async function editorCookieIsValid(
  cookieValue: string | undefined,
): Promise<boolean> {
  const password = editorPassword();
  if (!password) {
    return process.env.NODE_ENV !== "production";
  }
  if (!cookieValue) {
    return false;
  }
  const expected = await editorSessionToken(password);
  if (cookieValue.length !== expected.length) {
    return false;
  }
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= cookieValue.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return mismatch === 0;
}

export async function requestHasEditorAccess(
  cookieValue: string | undefined,
): Promise<boolean> {
  if (!editorAuthRequired()) {
    return true;
  }
  return editorCookieIsValid(cookieValue);
}
