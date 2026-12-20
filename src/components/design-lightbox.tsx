import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { WhatsAppIcon } from "@/components/brand-icons";
import { Button } from "@/components/ui/button";
import { designEnquiryMessage, whatsappLink } from "@/config/site";
import { designAlt, type LanyardDesign } from "@/data/lanyard-designs";
import { designImage, preloadDesignImage } from "@/lib/images";
import { cn } from "@/lib/utils";

interface DesignLightboxProps {
  designs: LanyardDesign[];
  /** Index of the open design, or null when closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

const ease = [0.22, 1, 0.36, 1] as const;

export function DesignLightbox({ designs, index, onIndexChange, onClose }: DesignLightboxProps) {
  const open = index !== null && index >= 0 && index < designs.length;
  const design = open ? designs[index] : null;
  const [direction, setDirection] = useState(0);
  const count = designs.length;

  const go = (delta: number) => {
    if (index === null || count < 2) return;
    setDirection(delta);
    onIndexChange((index + delta + count) % count);
  };

  // Warm up neighbouring images so next / previous feel instant.
  useEffect(() => {
    if (index === null || count < 2) return;
    preloadDesignImage(designs[(index + 1) % count].image);
    preloadDesignImage(designs[(index - 1 + count) % count].image);
  }, [index, designs, count]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) go(1);
    else if (info.offset.x > 60 || info.velocity.x > 400) go(-1);
  };

  const navButton =
    "grid size-11 place-items-center rounded-full bg-white/8 text-white outline-none transition-[background-color,transform] hover:bg-white/16 focus-visible:ring-2 focus-visible:ring-white/70 active:scale-90";

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {open && design && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[#0e0e0e]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  go(1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  go(-1);
                }
              }}
            >
              <motion.div
                className="fixed inset-0 z-50 flex flex-col text-white outline-none"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.3, ease }}
              >
                {/* Top bar */}
                <div className="flex h-16 shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
                  <p className="text-xs font-semibold tracking-[0.14em] text-white/60 uppercase tabular-nums">
                    {index + 1} <span className="text-white/30">/ {count}</span>
                  </p>
                  <Dialog.Close className={navButton} aria-label="Close preview">
                    <X className="size-5" aria-hidden="true" />
                  </Dialog.Close>
                </div>

                {/* Image stage — clicking the empty area closes the preview */}
                <div
                  className="relative min-h-0 flex-1 px-4 sm:px-20"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) onClose();
                  }}
                >
                  <div
                    className="grid size-full place-items-center [container-type:size]"
                    onClick={(e) => {
                      if (e.target === e.currentTarget) onClose();
                    }}
                  >
                    <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                      <motion.img
                        key={design.id}
                        {...designImage(design.image, 1600)}
                        sizes="(min-width: 1024px) 80vh, 100vw"
                        alt={designAlt(design)}
                        width={1600}
                        height={1600}
                        decoding="async"
                        draggable={false}
                        custom={direction}
                        variants={{
                          enter: (d: number) => ({ opacity: 0, x: d * 60 }),
                          center: { opacity: 1, x: 0 },
                          exit: (d: number) => ({ opacity: 0, x: d * -60 }),
                        }}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.35, ease }}
                        drag={count > 1 ? "x" : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.5}
                        onDragEnd={onDragEnd}
                        className="aspect-square w-[min(100cqw,100cqh)] cursor-grab touch-pan-y rounded-sm bg-white/5 object-contain active:cursor-grabbing"
                      />
                    </AnimatePresence>
                  </div>

                  {count > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous design"
                        onClick={() => go(-1)}
                        className={cn(navButton, "absolute top-1/2 left-5 hidden -translate-y-1/2 sm:grid")}
                      >
                        <ChevronLeft className="size-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next design"
                        onClick={() => go(1)}
                        className={cn(navButton, "absolute top-1/2 right-5 hidden -translate-y-1/2 sm:grid")}
                      >
                        <ChevronRight className="size-5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>

                {/* Details + enquiry */}
                <div className="shrink-0 px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
                  <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold tracking-[0.14em] text-white/50 uppercase">
                          {design.id} · {design.category}
                        </p>
                        <Dialog.Title className="mt-1 truncate text-xl font-semibold tracking-tight sm:text-2xl">
                          {design.name}
                        </Dialog.Title>
                      </div>
                      {count > 1 && (
                        <div className="flex shrink-0 gap-2 sm:hidden">
                          <button type="button" aria-label="Previous design" onClick={() => go(-1)} className={navButton}>
                            <ChevronLeft className="size-5" aria-hidden="true" />
                          </button>
                          <button type="button" aria-label="Next design" onClick={() => go(1)} className={navButton}>
                            <ChevronRight className="size-5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 sm:border-0 sm:pt-0">
                      <p className="text-sm text-white/60">Interested in this design?</p>
                      <Button asChild variant="brand" size="sm" className="h-10 px-5">
                        <a
                          href={whatsappLink(designEnquiryMessage(design.id, design.name))}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <WhatsAppIcon className="size-4" />
                          Contact Us
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
