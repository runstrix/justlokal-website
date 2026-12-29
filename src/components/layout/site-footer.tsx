import { Link } from "react-router-dom";
import { ArrowUpRight, LockKeyhole } from "lucide-react";

import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/brand-icons";
import { Logo } from "@/components/logo";
import { siteConfig, whatsappLink } from "@/config/site";

// WhatsApp first, then any social links set in config (empty ones are hidden).
const contacts = [
  { href: whatsappLink("Hi JustLokal! I'd like to ask about a custom lanyard."), label: "WhatsApp", Icon: WhatsAppIcon },
  { href: siteConfig.social.instagram, label: "Instagram", Icon: InstagramIcon },
  { href: siteConfig.social.tiktok, label: "TikTok", Icon: TikTokIcon },
  { href: siteConfig.social.facebook, label: "Facebook", Icon: FacebookIcon },
].filter((s) => s.href);

const year = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-surface">
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:px-8 sm:pt-20 lg:px-12">
        <div className="flex flex-col gap-12 md:flex-row md:items-start md:gap-14 lg:gap-24">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{siteConfig.tagline}</p>
          </div>

          <div className="flex gap-16 sm:gap-24 lg:gap-32">
            <nav aria-label="Footer">
              <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Explore</p>
              <ul className="mt-4 space-y-1">
                <li>
                  <Link to="/" className="inline-flex h-9 items-center text-sm font-semibold hover:text-brand">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/gallery" className="inline-flex h-9 items-center text-sm font-semibold hover:text-brand">
                    Gallery
                  </Link>
                </li>
              </ul>
            </nav>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Contact</p>
              <ul className="mt-4 space-y-1">
                {contacts.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex h-9 items-center gap-2 text-sm font-semibold transition-colors hover:text-brand"
                    >
                      <Icon className="size-4 shrink-0" />
                      {label}
                      <ArrowUpRight
                        className="size-3.5 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex items-center justify-between gap-4 border-t border-foreground/10 pt-6 text-xs text-muted-foreground sm:mt-16">
          <p>© {year} JustLokal. All rights reserved.</p>
          <Link
            to="/admin"
            rel="nofollow"
            className="-my-2 inline-flex h-9 items-center gap-1.5 rounded-[3px] px-2 -mr-2 font-semibold text-muted-foreground/70 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
