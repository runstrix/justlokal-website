import type { LanyardCategory } from "@/data/lanyard-designs";

/**
 * Corrections for designs uploaded from the /admin page.
 *
 * Uploaded designs are stored in Vercel Blob, not in this repo. To rename one,
 * change its category or put it on the homepage, add a line here, e.g.
 *
 *   "JL-33": { name: "Rose Meridian", category: "Batik", featured: true },
 *
 * Any field left out keeps the value from the upload.
 */
export const designOverrides: Record<
  string,
  Partial<{ name: string; category: LanyardCategory; featured: boolean; hidden: boolean }>
> = {};
