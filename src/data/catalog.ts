import { useSyncExternalStore } from "react";

import { categories as defaultCategories, lanyardDesigns, type LanyardDesign } from "@/data/lanyard-designs";

/**
 * The live catalogue = the built-in list (src/data/lanyard-designs.ts) with the
 * owner's edits from /admin applied on top: category list and order, names,
 * categories, homepage picks and display order. Edits load from /api/catalog.
 */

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
export interface Catalog {
  categories: string[];
  designs: LanyardDesign[];
}

export function applySettings(settings: CatalogSettings): Catalog {
  const categories = settings.categories?.length ? settings.categories : defaultCategories;
  const edits = settings.designs ?? {};
  let designs = lanyardDesigns.map((d) => {
    const e = edits[d.id];
    return e ? { ...d, name: e.name ?? d.name, category: e.category ?? d.category, featured: e.featured ?? d.featured } : d;
  });
  if (settings.order?.length) {
    const rank = new Map(settings.order.map((id, i) => [id, i]));
    designs = designs
      .map((d, i) => ({ d, key: rank.get(d.id) ?? settings.order!.length + i }))
      .sort((a, b) => a.key - b.key)
      .map((x) => x.d);
  }
  return { categories, designs };
}

let settings: CatalogSettings = {};
let catalog: Catalog = applySettings(settings);
const fallback = catalog;
const listeners = new Set<() => void>();

/** Replace the settings (the /admin page calls this after saving). */
export function setCatalogSettings(next: CatalogSettings) {
  settings = next;
  catalog = applySettings(next);
  listeners.forEach((l) => l());
}

let started = false;
function load() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (import.meta.env.VITE_ROUTER === "hash") return; // static preview: no server
  fetch("/api/catalog")
    .then((r) => (r.ok ? r.json() : {}))
    .then((data: CatalogSettings) => {
      if (data && (data.categories || data.designs || data.order)) setCatalogSettings(data);
    })
    .catch(() => {});
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useCatalog(): Catalog {
  return useSyncExternalStore(subscribe, () => catalog, () => fallback);
}

export function currentSettings() {
  return settings;
}
