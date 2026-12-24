import { NavLink, Link } from "react-router-dom";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/gallery", label: "Gallery", end: false },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 sm:gap-16 sm:h-20 sm:px-8 lg:px-12">
        <Link to="/" aria-label="JustLokal — home" className="-m-2 rounded-sm p-2">
          <Logo />
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-1 sm:gap-6">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn(
                      "relative inline-flex h-11 items-center rounded-sm px-3 text-sm font-semibold transition-colors sm:px-1",
                      "after:absolute after:inset-x-3 after:bottom-2 after:h-0.5 after:origin-left after:bg-brand after:transition-transform after:duration-300 sm:after:inset-x-1",
                      isActive
                        ? "text-foreground after:scale-x-100"
                        : "text-muted-foreground after:scale-x-0 hover:text-foreground",
                    )
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <ThemeToggle className="-mr-2 ml-auto" />
      </div>
    </header>
  );
}
