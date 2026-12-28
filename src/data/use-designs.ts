import { useSyncExternalStore } from "react";

import { designOverrides } from "@/data/design-overrides";
import { categories, lanyardDesigns, type LanyardCategory, type LanyardDesign } from "@/data/lanyard-designs";

/**
 * Built-in designs (src/data/lanyard-designs.ts) plus any designs uploaded
 * from the /admin page, which live in Vercel Blob and load at runtime from
 * /api/designs. Built-in entries win if both have the same id.
 */

let uploaded: LanyardDesign[] = [];
let merged: LanyardDesign[] = lanyardDesigns;
const listeners = new Set<() => void>();

const BLOB_IMAGE = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/designs\/JL-\d+\.jpg$/i;

function toDesign(raw: unknown): LanyardDesign | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || !/^JL-\d+$/.test(r.id)) return null;
  if (typeof r.name !== "string" || !r.name.trim()) return null;
  if (!categories.includes(r.category as LanyardCategory)) return null;
  if (typeof r.image !== "string" || !BLOB_IMAGE.test(r.image)) return null;
  const fix = designOverrides[r.id] ?? {};
  if (fix.hidden) return null;
  return {
    id: r.id,
    name: fix.name ?? r.name.slice(0, 60),
    category: fix.category ?? (r.category as LanyardCategory),
    image: r.image,
    featured: fix.featured ?? r.featured === true,
  };
}

function setUploaded(list: LanyardDesign[]) {
  uploaded = list;
  const known = new Set(lanyardDesigns.map((d) => d.id));
  merged = [...lanyardDesigns, ...uploaded.filter((d) => !known.has(d.id))];
  listeners.forEach((l) => l());
}

/** Add a just-uploaded design straight away (the /admin page uses this). */
export function addUploadedDesign(design: LanyardDesign) {
  const d = toDesign(design);
  if (d && !uploaded.some((u) => u.id === d.id)) setUploaded([...uploaded, d]);
}

let started = false;
function load() {
  if (started || typeof window === "undefined") return;
  started = true;
  // Static previews have no server.
  if (import.meta.env.VITE_ROUTER === "hash") return;
  fetch("/api/designs")
    .then((r) => (r.ok ? r.json() : { designs: [] }))
    .then((data: { designs?: unknown[] }) => {
      const list = (data.designs ?? []).map(toDesign).filter((d): d is LanyardDesign => d !== null);
      if (list.length) setUploaded(list);
    })
    .catch(() => {});
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useDesigns(): LanyardDesign[] {
  return useSyncExternalStore(subscribe, () => merged, () => lanyardDesigns);
}

/** Highest JL number in the built-in list (the upload API counts on from here). */
export const staticMaxId = Math.max(0, ...lanyardDesigns.map((d) => Number(d.id.slice(3)) || 0));
