/**
 * POST /api/upload — owner-only design upload.
 *
 * The /admin page sends one image (resized to JPEG in the browser), the admin
 * password and optional name / category / featured flag. This function:
 *   1. checks the password,
 *   2. makes web-optimised copies (480 / 960 / 1600 px WebP) with sharp,
 *   3. stores everything in Vercel Blob and adds the design to
 *      catalog/designs.json, which the website reads at runtime.
 * New designs appear on the site within about a minute — no redeploy.
 *
 * Setup (Vercel dashboard, once):
 *   - Storage → Create → Blob (Public), connected to this project.
 *     That adds the Blob credentials automatically.
 *   - Environment variable ADMIN_PASSWORD.
 * Optional auto-naming: uses Vercel AI Gateway through the project's own
 * OIDC sign-in (no key to copy). ANTHROPIC_API_KEY, if set, is used instead.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { get, put } from "@vercel/blob";
import { getVercelOidcToken } from "@vercel/oidc";
import sharp from "sharp";

export const CATEGORIES = ["Corporate", "Batik", "Minimalist"] as const;
export const MANIFEST = "catalog/designs.json";
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const NAME_MAX = 40;
const WIDTHS = [480, 960, 1600] as const;

export interface UploadedDesign {
  id: string;
  name: string;
  category: string;
  image: string;
  featured: boolean;
  addedAt: string;
}

// ───────────────────────── pure helpers (unit-tested) ─────────────────────────

export function idNumber(id: string) {
  const m = /^JL-(\d+)$/.exec(id);
  return m ? Number(m[1]) : 0;
}

export function nextDesignId(existing: string[], staticMax: number): string {
  const next = Math.max(staticMax, 0, ...existing.map(idNumber)) + 1;
  return `JL-${String(next).padStart(2, "0")}`;
}

export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return (
    raw
      // oxlint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f"\\`<>]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, NAME_MAX)
      .trim()
  );
}

/** Pull {"name": ..., "category": ...} out of a model reply, tolerating extra text. */
export function parseSuggestion(text: string): { name: string; category: string } | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const parsed = JSON.parse(m[0]) as { name?: unknown; category?: unknown };
    const name = cleanName(parsed.name);
    const category = CATEGORIES.find((c) => c.toLowerCase() === String(parsed.category).toLowerCase()) ?? "";
    return name && category ? { name, category } : null;
  } catch {
    return null;
  }
}

export function isJpeg(buf: Buffer) {
  return buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

// ───────────────────────── auto name + category ─────────────────────────

const NAMING_PROMPT =
  "This is a custom lanyard strap design for a Malaysian lanyard catalogue. " +
  "Ignore the soft gradient background, the 'designed by justlokal' text and the printed code label; look only at the strap's colours and pattern.\n" +
  'Give it a short, elegant English display name of exactly 2 words (like "Crimson Cobalt", "Forest Chevron", "Midnight Racer") ' +
  "and pick the best category:\n" +
  "- Batik: batik, songket, floral or traditional Malaysian motifs\n" +
  "- Corporate: bold stripes, chevrons, geometric or sporty brand-style patterns\n" +
  "- Minimalist: mostly plain, one or two colours, very little pattern\n" +
  'Reply with only JSON: {"name": "...", "category": "Batik" | "Corporate" | "Minimalist"}';

async function suggestName(imageBase64: string): Promise<{ name: string; category: string } | null> {
  try {
    const direct = Boolean(process.env.ANTHROPIC_API_KEY);
    const client = direct
      ? new Anthropic({ timeout: 25_000, maxRetries: 1 })
      : new Anthropic({
          apiKey: await getVercelOidcToken(),
          baseURL: "https://ai-gateway.vercel.sh",
          timeout: 25_000,
          maxRetries: 1,
        });
    const response = await client.messages.create({
      model: direct ? "claude-opus-5-6" : "anthropic/claude-opus-5-6",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
            { type: "text", text: NAMING_PROMPT },
          ],
        },
      ],
    });
    if (response.stop_reason !== "end_turn") return null;
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    return parseSuggestion(text);
  } catch (err) {
    console.error("[upload] auto-naming unavailable:", err instanceof Error ? err.message : err);
    return null;
  }
}

// ───────────────────────── Blob catalogue ─────────────────────────

export async function readManifest(fresh: boolean): Promise<UploadedDesign[]> {
  const res = await get(MANIFEST, { access: "public", useCache: !fresh });
  if (!res || !res.stream) return [];
  const data = JSON.parse(await new Response(res.stream).text()) as { designs?: UploadedDesign[] };
  return Array.isArray(data.designs) ? data.designs : [];
}

interface Body {
  password?: unknown;
  image?: unknown;
  name?: unknown;
  category?: unknown;
  featured?: unknown;
  staticMax?: unknown;
}
interface Req {
  method?: string;
  body?: unknown;
}
interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(data: unknown): void;
}

export default async function handler(req: Req, res: Res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) return res.status(503).json({ error: "Upload belum disediakan: ADMIN_PASSWORD tiada di Vercel." });

  let body: Body;
  try {
    body = (typeof req.body === "string" ? JSON.parse(req.body) : req.body) as Body;
  } catch {
    return res.status(400).json({ error: "Data tidak sah." });
  }
  if (!body || typeof body !== "object") return res.status(400).json({ error: "Data tidak sah." });

  if (typeof body.password !== "string" || !safeEqual(body.password, adminPassword)) {
    await new Promise((r) => setTimeout(r, 1200)); // slow down guessing
    return res.status(401).json({ error: "Kata laluan salah." });
  }

  // Password-only check (the login step on /admin).
  if (body.image === undefined) return res.status(200).json({ ok: true });

  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return res.status(503).json({ error: "Upload belum disediakan: Blob storage belum disambung di Vercel." });
  }
  if (typeof body.image !== "string") return res.status(400).json({ error: "Gambar tiada." });
  const imageBase64 = body.image.replace(/^data:image\/jpeg;base64,/, "");
  const imageBuf = Buffer.from(imageBase64, "base64");
  if (!isJpeg(imageBuf)) return res.status(400).json({ error: "Gambar mesti JPEG." });
  if (imageBuf.length > MAX_IMAGE_BYTES) return res.status(413).json({ error: "Gambar terlalu besar (maks 4 MB)." });

  try {
    const designs = await readManifest(true);
    const staticMax = typeof body.staticMax === "number" ? body.staticMax : 0;
    const id = nextDesignId(
      designs.map((d) => d.id),
      staticMax,
    );

    let name = cleanName(body.name);
    let category: string = CATEGORIES.find((c) => c === body.category) ?? "";
    let autoBy: "ai" | "default" | null = null;
    if (!name || !category) {
      const suggestion = await suggestName(imageBase64);
      autoBy = suggestion ? "ai" : "default";
      if (!name) name = suggestion?.name ?? `Design ${id}`;
      if (!category) category = suggestion?.category ?? "Corporate";
    }

    // Original + web-optimised copies, same layout as /public/designs.
    const original = await put(`designs/${id}.jpg`, imageBuf, { access: "public", contentType: "image/jpeg" });
    await Promise.all(
      WIDTHS.map(async (w) => {
        const webp = await sharp(imageBuf)
          .resize({ width: w, withoutEnlargement: true })
          .webp({ quality: w >= 960 ? 72 : 78 })
          .toBuffer();
        await put(`designs/optimized/${id}-${w}.webp`, webp, { access: "public", contentType: "image/webp" });
      }),
    );

    const entry: UploadedDesign = {
      id,
      name,
      category,
      image: original.url,
      featured: body.featured === true,
      addedAt: new Date().toISOString(),
    };
    await put(MANIFEST, JSON.stringify({ designs: [...designs, entry] }, null, 2), {
      access: "public",
      contentType: "application/json",
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });

    return res.status(200).json({ ok: true, ...entry, autoBy });
  } catch (err) {
    console.error("[upload] failed:", err);
    return res.status(500).json({ error: "Upload gagal. Sila cuba lagi." });
  }
}
