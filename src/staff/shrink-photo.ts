import { MAX_PHOTO_BYTES } from "../lib/photo";

const LONGEST_SIDE = 1200;

/**
 * Makes a photo from a phone (often 5 MB) small enough to store and quick to load. Gives a JPEG as a data URL. Runs in the
 * browser; throws an Error with words for staff when the file can't be used.
 */
export async function shrinkPhoto(file: Blob): Promise<string> {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image)
    throw new Error(
      "This file can't be read as a photo. Take the photo again, or pick a JPEG or PNG.",
    );
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const draw = canvas.getContext("2d")!;
  // JPEG has no see-through parts: without this they turn black.
  draw.fillStyle = "#fff";
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (let quality = 0.85; quality > 0.2; quality -= 0.1) {
    const url = canvas.toDataURL("image/jpeg", quality);
    // Base64 is a third longer than the file.
    if ((url.length * 3) / 4 < MAX_PHOTO_BYTES) return url;
  }
  throw new Error("This photo has too much detail to store. Try another one.");
}
