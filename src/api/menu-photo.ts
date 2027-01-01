import { getStore } from "../lib/store";

/** A photo staff added to a dish. Public, like the menu. A new photo gets a new address, so this one can be kept for good. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const photo = /^[\w-]{16}$/.test(id) ? await getStore().getPhoto(id) : null;
  if (!photo)
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  return new Response(new Uint8Array(photo.data), {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
