# JustLokal — Lanyard Design Catalogue

A two-page catalogue website (Home + Gallery) for browsing JustLokal lanyard designs and enquiring on WhatsApp.
Not an e-commerce site: customers browse, preview a design large, and tap **Contact Us** to start an order.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · shadcn/ui conventions · Framer Motion · Lucide · React Router

---

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in /dist
npm run preview    # serve the production build locally
npm run typecheck  # TypeScript only
```

`npm run dev` and `npm run build` first run `scripts/optimize-images.mjs`, which creates web-sized
copies of every design image (480 / 960 / 1600 px WebP) in `public/designs/optimized/`.
The originals in `public/designs/` are never modified.

---

## ➕ Adding a new design (the only two steps)

1. Put the image in **`public/designs/`**, e.g. `public/designs/JL-31.jpg`
2. Add one entry to **`src/data/lanyard-designs.ts`**:

```ts
{
  id: "JL-31",
  name: "Sunset Batik",
  category: "Batik",          // "Corporate" | "Batik" | "Minimalist"
  image: "/designs/JL-31.jpg",
  featured: false,            // true = also show in the homepage carousel
},
```

That's it. The gallery, category filter counts, design count, large preview, WhatsApp
message and (if `featured`) the homepage carousel all update automatically.

- The order of the list is the order shown on the site.
- To add a new category, add it to the `categories` array at the top of the same file.

---

## Configuration

`src/config/site.ts`

| Setting | What it does |
| --- | --- |
| `whatsappNumber` | International format, digits only (`60117564286`) |
| `social.instagram / tiktok / facebook` | Leave `""` to hide an icon |
| `url` | Live domain, used for SEO/Open Graph — **update before launch** |

Also update `og:url` / `og:image` in `index.html` to the live domain.

Brand colour (`--brand: #ec2028`, from the official logo) and all other tokens live in `src/index.css`.
Replace `public/logo/justlokal-logo.png` to change the logo.

---

## Project structure

```
public/
  designs/              original design images (JL-01.jpg …)
    optimized/          auto-generated WebP sizes (don't edit)
  logo/                 justlokal-logo.png
  og-image.jpg          social share image
src/
  components/
    ui/                 shadcn-style primitives
      button.tsx
      perspective-gallery.tsx   ← your PerspectiveGallery, adapted for real images
      arrow-fill-button.tsx     ← your ArrowFillButton, adapted (Explore / See All Designs)
      how-it-works.tsx          ← your how-it-works-01, adapted (edit the steps copy here)
    layout/             site-header.tsx, site-footer.tsx
    design-card.tsx     gallery grid card
    design-lightbox.tsx large preview + WhatsApp CTA
    reveal.tsx, seo.tsx, logo.tsx, brand-icons.tsx
  config/site.ts        contact details & settings
  data/lanyard-designs.ts   ← single source of truth for designs
  lib/utils.ts          cn() helper (shadcn)
  lib/images.ts         responsive image helpers
  pages/home.tsx, pages/gallery.tsx
```

### Why `components/ui`?

shadcn/ui's CLI installs components into the folder set by `aliases.ui` in `components.json`
(here `@/components/ui` → `src/components/ui`). Keeping primitives there means
`npx shadcn@latest add dialog` (or any other component) drops straight in next to `button.tsx`
and `perspective-gallery.tsx`, and imports like `@/components/ui/button` keep working.
The `@/*` alias is configured in `tsconfig.json`, `tsconfig.app.json` and `vite.config.ts`.

### Starting from scratch with the shadcn CLI (reference)

This project is already configured. For a fresh project the equivalent setup is:

```bash
npm create vite@latest my-app -- --template react-ts
cd my-app
npm install tailwindcss @tailwindcss/vite
# add `@import "tailwindcss";` to src/index.css, the tailwindcss() Vite plugin,
# and the "@/*": ["./src/*"] path alias to tsconfig.json + tsconfig.app.json + vite.config.ts
npx shadcn@latest init
npx shadcn@latest add button
```

---

## Features

- **Homepage:** editorial hero, *How It Works* three steps, smooth scroll to *Find Your Inspiration*, perspective carousel of
  `featured` designs (arrow keys, prev/next, mouse sweep, touch swipe, click the front card to enlarge).
- **Gallery:** All / Corporate / Batik / Minimalist filters with counts, animated grid (2 → 3 → 4 columns).
  The filter and open design live in the URL (`/gallery?category=batik&design=JL-09`), so links can be shared.
- **Preview:** large image, ← / → keys, swipe, Esc or click outside to close, design name & ID,
  and *Interested in this design? Contact Us* → WhatsApp with the design ID prefilled.
- Respects `prefers-reduced-motion`, keyboard accessible, semantic HTML, alt text, per-page titles and descriptions.

## Deploying

The site uses clean URLs (`/gallery`), so the host must serve `index.html` for unknown paths.
`public/_redirects` (Netlify) and `vercel.json` (Vercel) are included for this.

For a static preview inside a sub-folder, build with hash routing:

```bash
VITE_BASE=./ VITE_ROUTER=hash npm run build
```

## Managing the gallery (/admin)

The footer's **Admin** link opens `/admin`, where the owner can add, rename,
reorder and delete categories, rename designs, move them between categories,
pick homepage designs and change the display order. Edits are saved to Vercel
Blob (`catalog/settings.json`) and applied on top of `src/data/lanyard-designs.ts`.

Vercel setup (once): a Blob store connected to the project, and an
`ADMIN_PASSWORD` environment variable. Redeploy after changing either.
