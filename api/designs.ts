/**
 * GET /api/designs — designs uploaded from /admin (stored in Vercel Blob).
 * The website merges these with the built-in list in src/data/lanyard-designs.ts.
 * Cached at the edge for a minute so visitors don't each hit storage.
 */
import { get } from "@vercel/blob";

interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(data: unknown): void;
}

export default async function handler(_req: unknown, res: Res) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return res.status(200).json({ designs: [] });
  try {
    const blob = await get("catalog/designs.json", { access: "public" });
    if (!blob || !blob.stream) return res.status(200).json({ designs: [] });
    const data = JSON.parse(await new Response(blob.stream).text()) as { designs?: unknown[] };
    return res.status(200).json({ designs: Array.isArray(data.designs) ? data.designs : [] });
  } catch (err) {
    console.error("[designs] failed:", err);
    res.setHeader("Cache-Control", "public, s-maxage=10");
    return res.status(200).json({ designs: [] });
  }
}
