/** Photos staff add to dishes. The browser makes them small before sending; the server checks them again. */
export const MAX_PHOTO_BYTES = 300 * 1024;
const PHOTO_PATH = "/menu-photos/";

export interface Photo {
  type: "image/jpeg" | "image/png" | "image/webp";
  data: Uint8Array;
}

/** Each photo gets its own address and never changes, so browsers can keep it. */
export const photoUrl = (id: string) => PHOTO_PATH + id;

/** The id in such an address; null for a photo from the site's own files. */
export const photoId = (url: string | null | undefined) =>
  url?.startsWith(PHOTO_PATH) ? url.slice(PHOTO_PATH.length) : null;

/** What a file really is, by its first bytes. Its name and the type the browser claims can be anything. */
export function photoType(data: Uint8Array): Photo["type"] | null {
  const starts = (at: number, ...bytes: number[]) =>
    bytes.every((b, i) => data[at + i] === b);
  const text = (s: string) => [...s].map((c) => c.charCodeAt(0));
  if (starts(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0, 0x89, ...text("PNG\r\n"), 0x1a, 0x0a)) return "image/png";
  if (starts(0, ...text("RIFF")) && starts(8, ...text("WEBP")))
    return "image/webp";
  return null;
}
