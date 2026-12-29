/**
 * /api/catalog — gallery settings edited on the owner-only /admin page.
 *
 *   GET   public, edge-cached 60s. Returns the saved settings (or {}).
 *   POST  { password }            → checks the password only.
 *         { password, settings }  → validates and saves the settings.
 *
 * Settings live in Vercel Blob at catalog/settings.json and are applied on top
 * of src/data/lanyard-designs.ts in the browser. Images still come from the repo.
 *
 * Setup (Vercel dashboard, once):
 *   - Storage → Create → Blob, connected to this project (adds its credentials).
 *   - Environment variable ADMIN_PASSWORD.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { get, put } from "@vercel/blob";

export const SETTINGS_PATH = "catalog/settings.json";
const MAX_CATEGORIES = 30;
const MAX_TEXT = 40;

export interface DesignSetting {
  name?: string;
  category?: string;
  featured?: boolean;
}
export interface CatalogSettings {
  categories?: string[];
  order?: string[];
  designs?: Record<string, DesignSetting>;
  updatedAt?: string;
}

// ───────────────────────── validation (unit-tested) ─────────────────────────

export function cleanText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return (
    raw
      // oxlint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f"\\`<>]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_TEXT)
      .trim()
  );
}

const ID = /^JL-\d{1,4}$/;

/** Returns clean settings, or a Malay error message for the admin page. */
export function validateSettings(raw: unknown): CatalogSettings | string {
  if (!raw || typeof raw !== "object") return "Data tidak sah.";
  const r = raw as Record<string, unknown>;

  const categories: string[] = [];
  if (!Array.isArray(r.categories)) return "Senarai kategori tiada.";
  for (const c of r.categories) {
    const name = cleanText(c);
    if (!name) continue;
    if (categories.some((x) => x.toLowerCase() === name.toLowerCase())) return `Kategori "${name}" berulang.`;
    if (name.toLowerCase() === "all") return 'Nama kategori "All" tidak dibenarkan.';
    categories.push(name);
  }
  if (categories.length === 0) return "Sekurang-kurangnya satu kategori diperlukan.";
  if (categories.length > MAX_CATEGORIES) return `Maksimum ${MAX_CATEGORIES} kategori.`;

  const order: string[] = [];
  if (Array.isArray(r.order)) {
    for (const id of r.order) if (typeof id === "string" && ID.test(id) && !order.includes(id)) order.push(id);
  }

  const designs: Record<string, DesignSetting> = {};
  if (r.designs && typeof r.designs === "object") {
    for (const [id, v] of Object.entries(r.designs as Record<string, unknown>)) {
      if (!ID.test(id) || !v || typeof v !== "object") continue;
      const d = v as Record<string, unknown>;
      const out: DesignSetting = {};
      const name = cleanText(d.name);
      if (name) out.name = name;
      if (typeof d.category === "string") {
        const cat = categories.find((c) => c === cleanText(d.category));
        if (!cat) return `${id}: kategori "${d.category}" tiada dalam senarai.`;
        out.category = cat;
      }
      if (typeof d.featured === "boolean") out.featured = d.featured;
      if (Object.keys(out).length) designs[id] = out;
    }
  }
  return { categories, order, designs, updatedAt: new Date().toISOString() };
}

function safeEqual(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

// ───────────────────────── handler ─────────────────────────

interface Req {
  method?: string;
  body?: unknown;
}
interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(data: unknown): void;
}

const blobReady = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

async function readSettings(fresh: boolean): Promise<CatalogSettings> {
  const res = await get(SETTINGS_PATH, { access: "public", useCache: !fresh });
  if (!res || !res.stream) return {};
  return JSON.parse(await new Response(res.stream).text()) as CatalogSettings;
}

export default async function handler(req: Req, res: Res) {
  if (req.method === "GET") {
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
    if (!blobReady()) return res.status(200).json({});
    try {
      return res.status(200).json(await readSettings(false));
    } catch (err) {
      console.error("[catalog] read failed:", err);
      res.setHeader("Cache-Control", "public, s-maxage=10");
      return res.status(200).json({});
    }
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) return res.status(503).json({ error: "Belum disediakan: ADMIN_PASSWORD tiada di Vercel." });

  let body: { password?: unknown; settings?: unknown };
  try {
    body = (typeof req.body === "string" ? JSON.parse(req.body) : req.body) as typeof body;
  } catch {
    return res.status(400).json({ error: "Data tidak sah." });
  }
  if (!body || typeof body.password !== "string" || !safeEqual(body.password, adminPassword)) {
    await new Promise((r) => setTimeout(r, 1200)); // slow down guessing
    return res.status(401).json({ error: "Kata laluan salah." });
  }
  if (!blobReady()) return res.status(503).json({ error: "Belum disediakan: Blob storage belum disambung di Vercel." });

  try {
    // Login step: hand back the latest saved settings (bypassing the cache).
    if (body.settings === undefined) return res.status(200).json({ ok: true, settings: await readSettings(true) });

    const settings = validateSettings(body.settings);
    if (typeof settings === "string") return res.status(400).json({ error: settings });
    await put(SETTINGS_PATH, JSON.stringify(settings, null, 2), {
      access: "public",
      contentType: "application/json",
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });
    return res.status(200).json({ ok: true, settings });
  } catch (err) {
    console.error("[catalog] save failed:", err);
    return res.status(500).json({ error: "Gagal simpan. Sila cuba lagi." });
  }
}
