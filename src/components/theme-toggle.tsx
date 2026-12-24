import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

const KEY = "jl-theme";

function isDark() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

/** Light / dark switch. The saved choice is applied before paint by a script in index.html. */
export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(isDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0c0c0c" : "#ffffff");
    try {
      localStorage.setItem(KEY, dark ? "dark" : "light");
    } catch {
      /* storage unavailable — the choice just won't be remembered */
    }
  }, [dark]);

  return (
    <button
      type="button"
      onClick={() => setDark((d) => !d)}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={dark}
      className={cn(
        "relative grid size-11 place-items-center overflow-hidden rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Sun
        className={cn("absolute size-[18px] transition-[transform,opacity] duration-500 ease-out-quint", dark ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0")}
        aria-hidden="true"
      />
      <Moon
        className={cn("absolute size-[18px] transition-[transform,opacity] duration-500 ease-out-quint", dark ? "-translate-y-6 opacity-0" : "translate-y-0 opacity-100")}
        aria-hidden="true"
      />
    </button>
  );
}
