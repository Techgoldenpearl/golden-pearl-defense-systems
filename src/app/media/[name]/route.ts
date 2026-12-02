import { promises as fs } from "fs";
import path from "path";
import { UPLOADS } from "@/server/store";

const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };

/**
 * Serves images uploaded while running on a normal machine, from /data/uploads
 * (they live outside /public so they are available immediately). The images
 * that ship with the site are in /public/media, which Next serves first; on
 * Vercel new uploads go to Blob and are linked by their own URL, so this route
 * only ever answers for local uploads.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  // Plain file names only: nothing that could climb out of the uploads folder.
  const match = /^[a-z0-9][a-z0-9-]{0,80}\.(webp|png|jpe?g)$/i.exec(name);
  if (!match) return new Response("Not found", { status: 404 });
  try {
    const data = await fs.readFile(path.join(UPLOADS, name));
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": TYPES[match[1].toLowerCase()], "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
