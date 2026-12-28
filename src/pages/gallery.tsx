import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

import { DesignCard } from "@/components/design-card";
import { DesignLightbox } from "@/components/design-lightbox";
import { Reveal } from "@/components/reveal";
import { Seo } from "@/components/seo";
import { categories, type LanyardCategory } from "@/data/lanyard-designs";
import { useDesigns } from "@/data/use-designs";
import { cn } from "@/lib/utils";

type Filter = "All" | LanyardCategory;

const ease = [0.22, 1, 0.36, 1] as const;

export default function GalleryPage() {
  const [params, setParams] = useSearchParams();
  const lanyardDesigns = useDesigns();

  // Filter and open design live in the URL, so they can be shared and survive refresh.
  const rawCategory = params.get("category");
  const filter: Filter =
    categories.find((c) => c.toLowerCase() === rawCategory?.toLowerCase()) ?? "All";

  const visible = useMemo(
    () => (filter === "All" ? lanyardDesigns : lanyardDesigns.filter((d) => d.category === filter)),
    [filter, lanyardDesigns],
  );

  const openId = params.get("design");
  const openIndex = openId ? visible.findIndex((d) => d.id === openId) : -1;

  const update = (changes: Record<string, string | null>, replace = true) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes)) {
          if (v === null) next.delete(k);
          else next.set(k, v);
        }
        return next;
      },
      { replace, preventScrollReset: true },
    );
  };

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "All", label: "All Designs", count: lanyardDesigns.length },
    ...categories.map((c) => ({
      value: c,
      label: c,
      count: lanyardDesigns.filter((d) => d.category === c).length,
    })),
  ];

  return (
    <>
      <Seo
        title={filter === "All" ? "Gallery — JustLokal Lanyard Designs" : `${filter} Lanyard Designs — JustLokal`}
        description={`Browse ${visible.length} ${filter === "All" ? "" : `${filter.toLowerCase()} `}custom lanyard designs by JustLokal. Tap any design to view it larger and enquire on WhatsApp.`}
      />

      <section aria-labelledby="gallery-title" className="mx-auto max-w-7xl px-5 pt-12 pb-24 sm:px-8 sm:pt-20 sm:pb-32 lg:px-12">
        <Reveal>
          <p className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
            The collection
          </p>
          <h1
            id="gallery-title"
            className="mt-6 text-[clamp(2.4rem,6vw,5.25rem)] leading-[1] font-semibold tracking-[-0.045em] text-balance"
          >
            Explore Our Designs
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
            Find the perfect design for your next custom lanyard.
          </p>
        </Reveal>

        {/* Filters */}
        <div className="relative z-30 -mx-5 mt-12 sm:sticky bg-background/90 px-5 py-3 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 sm:top-20 sm:-mx-8 sm:mt-16 sm:px-8 lg:-mx-12 lg:px-12">
          <div className="flex items-center justify-between gap-6">
            <div
              role="group"
              aria-label="Filter designs by category"
              className="flex flex-wrap gap-1.5"
            >
              {filters.map((f) => {
                const active = f.value === filter;
                return (
                  <button
                    key={f.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update({ category: f.value === "All" ? null : f.value.toLowerCase(), design: null })}
                    className={cn(
                      "relative inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 sm:px-4 text-sm font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring",
                      active ? "text-background" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="active-filter"
                        className="absolute inset-0 rounded-full bg-foreground"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                    <span className="relative">{f.label}</span>
                    <span className={cn("relative text-xs tabular-nums", active ? "text-background/60" : "text-foreground/35")}>
                      {f.count}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="hidden shrink-0 text-sm text-muted-foreground md:block" aria-live="polite">
              Showing <span className="font-semibold text-foreground tabular-nums">{visible.length}</span>{" "}
              {visible.length === 1 ? "design" : "designs"}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground md:hidden" aria-live="polite">
          Showing <span className="font-semibold text-foreground tabular-nums">{visible.length}</span>{" "}
          {visible.length === 1 ? "design" : "designs"}
        </p>

        {/* Grid */}
        {visible.length > 0 ? (
          <motion.ul layout className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:mt-10 sm:gap-x-6 sm:gap-y-14 md:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((design, i) => (
                <motion.li
                  key={design.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.45, ease }}
                >
                  <DesignCard design={design} priority={i < 4} onOpen={() => update({ design: design.id }, false)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        ) : (
          <p className="mt-16 text-center text-muted-foreground">No designs in this category yet — check back soon.</p>
        )}
      </section>

      <DesignLightbox
        designs={visible}
        index={openIndex >= 0 ? openIndex : null}
        onIndexChange={(i) => update({ design: visible[i].id })}
        onClose={() => update({ design: null })}
      />
    </>
  );
}
