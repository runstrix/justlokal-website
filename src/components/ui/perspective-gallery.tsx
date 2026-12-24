"use client";
/**
 * PerspectiveGallery
 * ------------------
 * Based on the supplied `perspective-gallery.tsx`, adapted to show real
 * lanyard design photos instead of gradient cards.
 *
 * Kept from the original:
 *  - the perspective (rotateY / depth / scale) layout driven by a rAF easing loop
 *  - active slide interaction (click a card, or move the mouse across the strip)
 *  - previous / next buttons with the "n / total" counter
 *  - ← / → keyboard navigation
 *  - prefers-reduced-motion support (jumps instead of easing)
 *
 * Added:
 *  - square image cards (object-contain, so artwork is never distorted)
 *  - swipe left / right on touch screens
 *  - clicking the active card calls `onOpen` (used to open the large preview)
 *  - the animation loop sleeps once the strip has settled
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";

import { cn } from "@/lib/utils";
import { designImage } from "@/lib/images";
import { designAlt, type LanyardDesign } from "@/data/lanyard-designs";

export interface PerspectiveGalleryProps {
  designs: LanyardDesign[];
  /** Called when the user clicks the card that is already in front. */
  onOpen?: (index: number) => void;
  /** Accessible name for the carousel. */
  label?: string;
  initialIndex?: number;
  className?: string;
}

export function PerspectiveGallery({
  designs,
  onOpen,
  label = "Featured lanyard designs",
  initialIndex,
  className,
}: PerspectiveGalleryProps) {
  const count = designs.length;
  const [active, setActive] = useState(() =>
    Math.min(Math.max(initialIndex ?? Math.floor(count / 2), 0), Math.max(count - 1, 0)),
  );
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const pos = useRef(active);
  const target = useRef(active);
  const raf = useRef(0);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  const clamp = useCallback((n: number) => Math.max(0, Math.min(count - 1, n)), [count]);

  // Lays out every card for the current (eased) position.
  const render = useCallback(() => {
    const w = cards.current[0]?.offsetWidth ?? 280;
    cards.current.forEach((el, i) => {
      if (!el) return;
      const d = i - pos.current;
      const a = Math.min(Math.abs(d), 3);
      el.style.transform = `translate3d(${d * w * 0.74}px,0,${-a * 110}px) rotateY(${
        Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 38
      }deg) scale(${1 - a * 0.04})`;
      el.style.opacity = String(1 - Math.min(a / 3.4, 0.85));
      el.style.zIndex = String(100 - Math.round(a * 10));
      el.style.visibility = Math.abs(d) > 3.6 ? "hidden" : "visible";
    });
  }, []);

  const tick = useCallback(() => {
    const step = () => {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const diff = target.current - pos.current;
      pos.current = reduce || Math.abs(diff) < 0.001 ? target.current : pos.current + diff * 0.1;
      render();
      raf.current = pos.current === target.current ? 0 : requestAnimationFrame(step);
    };
    step();
  }, [render]);

  const wake = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    target.current = active;
    wake();
  }, [active, wake]);

  useLayoutEffect(() => {
    render();
    const onResize = () => render();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [count, render]);

  const go = (delta: number) => setActive((a) => clamp(a + delta));
  const current = designs[active];

  if (!count) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          go(1);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(-1);
        }
      }}
      className={cn(
        "relative flex w-full flex-col items-center overflow-hidden rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
    >
      <div
        ref={stage}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          setActive(clamp(Math.round(((e.clientX - r.left) / r.width) * (count - 1))));
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          swipeStart.current = { x: e.clientX, y: e.clientY };
          suppressClick.current = false;
        }}
        onPointerUp={(e) => {
          const s = swipeStart.current;
          swipeStart.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          const dy = e.clientY - s.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            suppressClick.current = true;
            go(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => (swipeStart.current = null)}
        className="relative h-(--card) w-full max-w-6xl touch-pan-y select-none [--card:min(21rem,64vw)] [perspective:1400px] [transform-style:preserve-3d]"
      >
        {designs.map((design, i) => {
          const img = designImage(design.image, 960);
          const isActive = i === active;
          return (
            <div
              key={design.id}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className="absolute top-0 left-1/2 -ml-[calc(var(--card)/2)] size-(--card) will-change-transform"
            >
              <button
                type="button"
                aria-label={isActive ? `View ${design.name} (${design.id}) larger` : `Show ${design.name} (${design.id})`}
                aria-current={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => {
                  if (suppressClick.current) {
                    suppressClick.current = false;
                    return;
                  }
                  if (isActive) onOpen?.(i);
                  else setActive(i);
                }}
                className={cn(
                  "group relative block size-full overflow-hidden rounded-md bg-surface text-left outline-none",
                  "shadow-[0_40px_70px_-40px_rgba(17,17,17,0.45)]",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive ? "cursor-zoom-in" : "cursor-pointer",
                )}
              >
                <img
                  src={img.src}
                  srcSet={img.srcSet}
                  sizes="(min-width: 640px) 21rem, 64vw"
                  alt={designAlt(design)}
                  width={960}
                  height={960}
                  loading={Math.abs(i - active) <= 2 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="size-full object-contain"
                />
                {isActive && onOpen && (
                  <span
                    aria-hidden="true"
                    className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-foreground opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                  >
                    <Expand className="size-3" /> View larger
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Active design caption */}
      <div className="mt-10 h-12 text-center" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-base font-semibold tracking-tight">{current.name}</p>
            <p className="mt-0.5 text-xs font-medium tracking-wide text-muted-foreground">
              {current.id} <span className="mx-1.5 text-foreground/20">/</span> {current.category}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          aria-label="Previous design"
          onClick={() => go(-1)}
          disabled={active === 0}
          className="grid size-11 place-items-center rounded-full border border-foreground/15 outline-none transition-[border-color,transform,opacity] hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring active:scale-90 disabled:opacity-30"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <p className="w-16 text-center text-sm font-medium tabular-nums text-muted-foreground">
          {active + 1} / {count}
        </p>
        <button
          type="button"
          aria-label="Next design"
          onClick={() => go(1)}
          disabled={active === count - 1}
          className="grid size-11 place-items-center rounded-full border border-foreground/15 outline-none transition-[border-color,transform,opacity] hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring active:scale-90 disabled:opacity-30"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
