/**
 * ─────────────────────────────────────────────────────────────
 *  SITE CONFIGURATION — edit contact details and links here.
 * ─────────────────────────────────────────────────────────────
 */
export const siteConfig = {
  name: "JustLokal",
  url: "https://justlokal.com", // TODO: replace with the live domain once known (used for SEO/OG tags)
  description:
    "Browse JustLokal's catalogue of custom lanyard designs — corporate, batik and minimalist templates ready to customise for your team or event.",
  tagline:
    "Custom lanyards, designed with care. Pick a template, make it yours, and we'll take it from there.",

  /**
   * WhatsApp number in international format, digits only, no "+" or leading 0.
   * Malaysia: 011-1756 4286  →  60117564286
   */
  whatsappNumber: "60117564286",

  /** Social links. Leave a value empty ("") to hide that icon. */
  social: {
    instagram: "https://www.instagram.com/justlokal.lanyard",
    tiktok: "",
    facebook: "",
  },
} as const;

/** Builds a WhatsApp link with an optional prefilled message. */
export function whatsappLink(message?: string) {
  const base = `https://wa.me/${siteConfig.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function designEnquiryMessage(id: string, name: string) {
  return `Hi JustLokal! I'm interested in lanyard design ${id} (${name}). Could you share more details on customising it?`;
}
