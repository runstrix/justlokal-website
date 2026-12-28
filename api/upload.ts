/**
 * POST /api/upload — owner-only design upload.
 *
 * The /admin page sends one image (already resized to JPEG in the browser),
 * the admin password and optional name / category / featured flag.
 * This function then makes ONE commit to GitHub that:
 *   1. adds  public/designs/JL-NN.jpg
 *   2. adds a matching entry to src/data/lanyard-designs.ts
 * Vercel redeploys automatically from that commit (about 1–2 minutes).
 *
 * Environment variables (Vercel → Project → Settings → Environment Variables):
 *   ADMIN_PASSWORD     required  the password typed on /admin
 *   GITHUB_TOKEN       required  fine-grained token, "Contents: Read and write" on the repo
 *   GITHUB_REPO        optional  default "runstrix/justlokal-website"
 *   GITHUB_BRANCH      optional  default "main"
 *   ANTHROPIC_API_KEY  optional  if set, Claude names + categorises designs left blank
 */
import { createHash, timingSafeEqual } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";

const DATA_PATH = "src/data/lanyard-designs.ts";
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const NAME_MAX = 40;

// ───────────────────────── pure helpers (unit-tested) ─────────────────────────

export function parseCategories(source: string): string[] {
  const m = source.match(/export const categories\s*=\s*\[([^\]]*)\]/);
  if (!m) throw new Error("Could not find `categories` in the data file.");
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

export function nextDesignId(source: string): string {
  const nums = [...source.matchAll(/id:\s*"JL-(\d+)"/g)].map((x) => Number(x[1]));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `JL-${String(next).padStart(2, "0")}`;
}

export function categoryCounts(source: string, categories: string[]): Record<string, number> {
  const counts = Object.fromEntries(categories.map((c) => [c, 0]));
  for (const m of source.matchAll(/category:\s*"([^"]+)"/g)) if (m[1] in counts) counts[m[1]]++;
  return counts;
}

export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    // oxlint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f"\\`<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX)
    .trim();
}

export function insertEntry(
  source: string,
  entry: { id: string; name: string; category: string; image: string; featured: boolean },
): string {
  const start = source.indexOf("export const lanyardDesigns");
  if (start < 0) throw new Error("Could not find `lanyardDesigns` in the data file.");
  const end = source.indexOf("\n];", start);
  if (end < 0) throw new Error("Could not find the end of the `lanyardDesigns` list.");
  const block =
    `\n  {\n` +
    `    id: ${JSON.stringify(entry.id)},\n` +
    `    name: ${JSON.stringify(entry.name)},\n` +
    `    category: ${JSON.stringify(entry.category)},\n` +
    `    image: ${JSON.stringify(entry.image)},\n` +
    `    featured: ${entry.featured ? "true" : "false"},\n` +
    `  },`;
  // Make sure the previous entry ends with a comma before appending.
  let head = source.slice(0, end).replace(/\s+$/, "");
  if (head.endsWith("}")) head += ",";
  return head + block + source.slice(end);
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

async function suggestWithClaude(
  imageBase64: string,
  categories: string[],
): Promise<{ name: string; category: string } | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  try {
    const client = new Anthropic({ timeout: 25_000, maxRetries: 1 });
    const response = await client.beta.messages.create({
      model: "claude-opus-5-6",
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "low",
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              name: { type: "string" },
              category: { type: "string", enum: categories },
            },
            required: ["name", "category"],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
            {
              type: "text",
              text:
                "This is a custom lanyard strap design for a Malaysian lanyard catalogue. " +
                "Ignore the soft gradient background and any printed code label; look only at the lanyard pattern.\n" +
                `Give it a short, elegant English display name of 2 words (e.g. "Crimson Cobalt", "Forest Chevron", "Teal Velocity") ` +
                "based on its main colours and motif, and pick the best category:\n" +
                "- Batik: batik, songket, floral or traditional Malaysian motifs\n" +
                "- Corporate: bold stripes, chevrons, geometric or brand-style patterns\n" +
                "- Minimalist: mostly plain, one or two colours, very little pattern",
            },
          ],
        },
      ],
    });
    if (response.stop_reason !== "end_turn") return null;
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const parsed = JSON.parse(text) as { name?: unknown; category?: unknown };
    const name = cleanName(parsed.name);
    const category = typeof parsed.category === "string" && categories.includes(parsed.category) ? parsed.category : "";
    if (!name || !category) return null;
    return { name, category };
  } catch (err) {
    console.error("[upload] Claude suggestion failed:", err);
    return null;
  }
}

// ───────────────────────── GitHub (one commit) ─────────────────────────

async function gh<T>(path: string, init: RequestInit = {}): Promise<T> {
  const repo = process.env.GITHUB_REPO || "runstrix/justlokal-website";
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "justlokal-admin-upload",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const err = new Error(`GitHub ${init.method || "GET"} ${path} → ${res.status} ${detail.slice(0, 200)}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return (await res.json()) as T;
}

interface Body {
  password?: unknown;
  image?: unknown;
  name?: unknown;
  category?: unknown;
  featured?: unknown;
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
  if (!adminPassword || !process.env.GITHUB_TOKEN) {
    return res.status(503).json({ error: "Upload belum disediakan: ADMIN_PASSWORD / GITHUB_TOKEN tiada di Vercel." });
  }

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

  // Password-only check (used by the login step on /admin).
  if (body.image === undefined) return res.status(200).json({ ok: true });

  if (typeof body.image !== "string") return res.status(400).json({ error: "Gambar tiada." });
  const imageBase64 = body.image.replace(/^data:image\/jpeg;base64,/, "");
  const imageBuf = Buffer.from(imageBase64, "base64");
  if (!isJpeg(imageBuf)) return res.status(400).json({ error: "Gambar mesti JPEG." });
  if (imageBuf.length > MAX_IMAGE_BYTES) return res.status(413).json({ error: "Gambar terlalu besar (maks 4 MB)." });

  const branch = process.env.GITHUB_BRANCH || "main";
  const featured = body.featured === true;
  let requestedName = cleanName(body.name);

  try {
    // Retry once if someone else pushed in between (ref update conflict).
    for (let attempt = 0; attempt < 2; attempt++) {
      const ref = await gh<{ object: { sha: string } }>(`/git/ref/heads/${branch}`);
      const headSha = ref.object.sha;
      const headCommit = await gh<{ tree: { sha: string } }>(`/git/commits/${headSha}`);
      const file = await gh<{ content: string }>(`/contents/${DATA_PATH}?ref=${headSha}`);
      const source = Buffer.from(file.content, "base64").toString("utf8");

      const categories = parseCategories(source);
      const id = nextDesignId(source);
      let category = typeof body.category === "string" && categories.includes(body.category) ? body.category : "";
      let autoBy: "claude" | "default" | null = null;

      if (!requestedName || !category) {
        const suggestion = await suggestWithClaude(imageBase64, categories);
        if (suggestion) {
          autoBy = "claude";
          if (!requestedName) requestedName = suggestion.name;
          if (!category) category = suggestion.category;
        } else {
          autoBy = "default";
          if (!requestedName) requestedName = `Design ${id}`;
          if (!category) {
            // Keep the catalogue balanced: use the category with the fewest designs.
            const counts = categoryCounts(source, categories);
            category = categories.reduce((a, b) => (counts[b] < counts[a] ? b : a));
          }
        }
      }

      const image = `/designs/${id}.jpg`;
      const updated = insertEntry(source, { id, name: requestedName, category, image, featured });

      const imageBlob = await gh<{ sha: string }>(`/git/blobs`, {
        method: "POST",
        body: JSON.stringify({ content: imageBase64, encoding: "base64" }),
      });
      const tree = await gh<{ sha: string }>(`/git/trees`, {
        method: "POST",
        body: JSON.stringify({
          base_tree: headCommit.tree.sha,
          tree: [
            { path: `public${image}`, mode: "100644", type: "blob", sha: imageBlob.sha },
            { path: DATA_PATH, mode: "100644", type: "blob", content: updated },
          ],
        }),
      });
      const commit = await gh<{ sha: string; html_url: string }>(`/git/commits`, {
        method: "POST",
        body: JSON.stringify({
          message: `Add design ${id} (${requestedName}, ${category})\n\nUploaded from the /admin page.`,
          tree: tree.sha,
          parents: [headSha],
        }),
      });
      try {
        await gh(`/git/refs/heads/${branch}`, {
          method: "PATCH",
          body: JSON.stringify({ sha: commit.sha, force: false }),
        });
      } catch (err) {
        if ((err as { status?: number }).status === 422 && attempt === 0) continue;
        throw err;
      }

      return res.status(200).json({ ok: true, id, name: requestedName, category, featured, autoBy, commitUrl: commit.html_url });
    }
    return res.status(409).json({ error: "Sila cuba lagi." });
  } catch (err) {
    console.error("[upload] failed:", err);
    const status = (err as { status?: number }).status;
    const msg =
      status === 401 || status === 403 || status === 404
        ? "GitHub menolak akses. Semak GITHUB_TOKEN di Vercel."
        : "Upload gagal. Sila cuba lagi.";
    return res.status(500).json({ error: msg });
  }
}
