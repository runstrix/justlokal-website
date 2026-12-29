/**
 * ─────────────────────────────────────────────────────────────
 *  LANYARD DESIGNS — the single source of truth for the website.
 * ─────────────────────────────────────────────────────────────
 *
 *  The homepage carousel, the gallery grid, the category filters,
 *  the design counts, the image preview and the WhatsApp enquiry
 *  button all read from this list.
 *
 *  TO ADD A NEW DESIGN
 *    1. Put the image in  /public/designs/   (e.g. JL-31.jpg)
 *    2. Add one entry to the `lanyardDesigns` list below.
 *  That's it. Web-optimised copies of the image are generated
 *  automatically when you run `npm run dev` or `npm run build`.
 *
 *  - `featured: true` shows the design in the homepage carousel.
 *  - The order of this list is the order shown on the website.
 *  - Names, categories, homepage picks and order can also be changed
 *    on the /admin page (saved in Vercel Blob, applied on top of this list).
 *
 *  NOTE: names, categories and featured picks are placeholders
 *  for the first draft — rename and re-sort freely.
 */

/** Default categories. The owner can add / rename / reorder them on /admin. */
export const categories: string[] = ["Corporate", "Batik", "Minimalist"];

export type LanyardCategory = string;

export interface LanyardDesign {
  /** Unique code shown to customers and sent in the WhatsApp message. */
  id: string;
  name: string;
  category: LanyardCategory;
  /** Path inside /public, e.g. "/designs/JL-01.jpg". */
  image: string;
  /** Show in the homepage "Find Your Inspiration" carousel. */
  featured: boolean;
  /** Optional custom alt text. Defaults to "<name> lanyard design (<id>)". */
  alt?: string;
}

export const lanyardDesigns: LanyardDesign[] = [
  {
    id: "JL-01",
    name: "Crimson Tone",
    category: "Minimalist",
    image: "/designs/JL-01.jpg",
    featured: false,
  },
  {
    id: "JL-02",
    name: "Navy Songket Tip",
    category: "Batik",
    image: "/designs/JL-02.jpg",
    featured: false,
  },
  {
    id: "JL-03",
    name: "Midnight Crimson",
    category: "Minimalist",
    image: "/designs/JL-03.jpg",
    featured: false,
  },
  {
    id: "JL-04",
    name: "Ivory Chevron",
    category: "Corporate",
    image: "/designs/JL-04.jpg",
    featured: true,
  },
  {
    id: "JL-05",
    name: "Navy Checker",
    category: "Minimalist",
    image: "/designs/JL-05.jpg",
    featured: false,
  },
  {
    id: "JL-06",
    name: "Hazard Stripe",
    category: "Corporate",
    image: "/designs/JL-06.jpg",
    featured: true,
  },
  {
    id: "JL-07",
    name: "Royal Maze",
    category: "Corporate",
    image: "/designs/JL-07.jpg",
    featured: false,
  },
  {
    id: "JL-08",
    name: "Scarlet Check",
    category: "Minimalist",
    image: "/designs/JL-08.jpg",
    featured: false,
  },
  {
    id: "JL-09",
    name: "Onyx Gold Motif",
    category: "Batik",
    image: "/designs/JL-09.jpg",
    featured: false,
  },
  {
    id: "JL-10",
    name: "Brushstroke Red",
    category: "Corporate",
    image: "/designs/JL-10.jpg",
    featured: false,
  },
  {
    id: "JL-11",
    name: "Maroon Varsity",
    category: "Corporate",
    image: "/designs/JL-11.jpg",
    featured: false,
  },
  {
    id: "JL-12",
    name: "Indigo Batik",
    category: "Batik",
    image: "/designs/JL-12.jpg",
    featured: false,
  },
  {
    id: "JL-13",
    name: "Deep Navy",
    category: "Minimalist",
    image: "/designs/JL-13.jpg",
    featured: false,
  },
  {
    id: "JL-14",
    name: "Maroon Bloom",
    category: "Batik",
    image: "/designs/JL-14.jpg",
    featured: false,
  },
  {
    id: "JL-15",
    name: "Violet Songket",
    category: "Batik",
    image: "/designs/JL-15.jpg",
    featured: false,
  },
  {
    id: "JL-16",
    name: "Black Songket",
    category: "Batik",
    image: "/designs/JL-16.jpg",
    featured: true,
  },
  {
    id: "JL-17",
    name: "Indigo Weave",
    category: "Corporate",
    image: "/designs/JL-17.jpg",
    featured: false,
  },
  {
    id: "JL-18",
    name: "Navy Gold Songket",
    category: "Batik",
    image: "/designs/JL-18.jpg",
    featured: false,
  },
  {
    id: "JL-19",
    name: "Gold Pucuk",
    category: "Batik",
    image: "/designs/JL-19.jpg",
    featured: false,
  },
  {
    id: "JL-20",
    name: "Lime Swirl",
    category: "Minimalist",
    image: "/designs/JL-20.jpg",
    featured: false,
  },
  {
    id: "JL-21",
    name: "Teal Velocity",
    category: "Corporate",
    image: "/designs/JL-21.jpg",
    featured: true,
  },
  {
    id: "JL-22",
    name: "Violet Strike",
    category: "Corporate",
    image: "/designs/JL-22.jpg",
    featured: true,
  },
  {
    id: "JL-23",
    name: "Emerald Floral",
    category: "Batik",
    image: "/designs/JL-23.jpg",
    featured: true,
  },
  {
    id: "JL-24",
    name: "Black Lace Gold",
    category: "Batik",
    image: "/designs/JL-24.jpg",
    featured: false,
  },
  {
    id: "JL-25",
    name: "Ocean Weave",
    category: "Corporate",
    image: "/designs/JL-25.jpg",
    featured: false,
  },
  {
    id: "JL-26",
    name: "Gilded Floral",
    category: "Batik",
    image: "/designs/JL-26.jpg",
    featured: true,
  },
  {
    id: "JL-27",
    name: "Navy Gold Accent",
    category: "Corporate",
    image: "/designs/JL-27.jpg",
    featured: false,
  },
  {
    id: "JL-28",
    name: "Navy Arc",
    category: "Corporate",
    image: "/designs/JL-28.jpg",
    featured: false,
  },
  {
    id: "JL-29",
    name: "Magenta Stripe",
    category: "Minimalist",
    image: "/designs/JL-29.jpg",
    featured: true,
  },
  {
    id: "JL-30",
    name: "Forest Chevron",
    category: "Corporate",
    image: "/designs/JL-30.jpg",
    featured: false,
  },
  {
    id: "JL-31",
    name: "Crimson Cobalt",
    category: "Corporate",
    image: "/designs/JL-31.jpg",
    featured: false,
  },
  {
    id: "JL-32",
    name: "Midnight Racer",
    category: "Corporate",
    image: "/designs/JL-32-v3.jpg",
    featured: false,
  },
  {
    id: "JL-33",
    name: "Cobalt Chevron",
    category: "Corporate",
    image: "/designs/JL-33.jpg",
    featured: false,
  },
  {
    id: "JL-34",
    name: "Maroon Arc",
    category: "Minimalist",
    image: "/designs/JL-34.jpg",
    featured: false,
  },
  {
    id: "JL-35",
    name: "Onyx Gold",
    category: "Minimalist",
    image: "/designs/JL-35.jpg",
    featured: false,
  },
  {
    id: "JL-36",
    name: "Ivory Honeycomb",
    category: "Corporate",
    image: "/designs/JL-36.jpg",
    featured: false,
  },
  {
    id: "JL-37",
    name: "Indigo Orbit",
    category: "Corporate",
    image: "/designs/JL-37.jpg",
    featured: false,
  },
];

export const featuredDesigns = lanyardDesigns.filter((d) => d.featured);

export function designAlt(design: LanyardDesign) {
  return design.alt ?? `${design.name} — ${design.category.toLowerCase()} lanyard design (${design.id})`;
}

if (import.meta.env.DEV) {
  const seen = new Set<string>();
  for (const d of lanyardDesigns) {
    if (seen.has(d.id)) console.warn(`[lanyard-designs] Duplicate design id "${d.id}" — ids must be unique.`);
    seen.add(d.id);
  }
}
