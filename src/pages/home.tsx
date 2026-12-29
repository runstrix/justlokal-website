import { useMemo, useState } from "react";
import { motion } from "framer-motion";

import { DesignLightbox } from "@/components/design-lightbox";
import { Reveal } from "@/components/reveal";
import { Seo } from "@/components/seo";
import { ArrowFillButton } from "@/components/ui/arrow-fill-button";
import { HowItWorks } from "@/components/ui/how-it-works";
import { NeuralCanvasHero } from "@/components/ui/neural-canvas-hero";
import { PerspectiveGallery } from "@/components/ui/perspective-gallery";
import { useCatalog } from "@/data/catalog";

const ease = [0.22, 1, 0.36, 1] as const;

export default function HomePage() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const { designs } = useCatalog();
  const featuredDesigns = useMemo(() => designs.filter((d) => d.featured), [designs]);

  const scrollToFeatured = () => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("featured")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <>
      <Seo title="JustLokal — Custom Lanyard Design Catalogue" />

      {/* ── Hero ───────────────────────────────────────────── */}
      <NeuralCanvasHero labelledBy="hero-title">
        <div className="mx-auto max-w-7xl px-5 pt-14 pb-24 sm:px-8 sm:pt-20 sm:pb-32 lg:px-12 lg:pt-24 lg:pb-36">
        <motion.h1
          id="hero-title"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.05, ease }}
          className="max-w-[15ch] text-[clamp(2.6rem,7.4vw,6.75rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance"
        >
          Let’s make choosing your lanyard design <span className="text-brand">easier.</span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease }}
          className="mt-8 sm:mt-10"
        >
          <p className="max-w-md text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl">
            Explore our collection of creative lanyard templates and customise them to match your style.
          </p>
          <ArrowFillButton direction="down" onClick={scrollToFeatured} className="mt-8">
            Explore Designs
          </ArrowFillButton>
        </motion.div>
        </div>
      </NeuralCanvasHero>

      {/* ── How it works ──────────────────────────────────── */}
      <HowItWorks className="pt-4 sm:pt-6 lg:pt-8" />

      {/* ── Featured designs ───────────────────────────────── */}
      {featuredDesigns.length > 0 && (
        <section
          id="featured"
          aria-labelledby="featured-title"
          className="scroll-mt-12 overflow-hidden py-20 sm:scroll-mt-16 sm:py-28 lg:py-32"
        >
          <Reveal className="mx-auto max-w-3xl px-5 text-center sm:px-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">Featured</p>
            <h2
              id="featured-title"
              className="mt-5 text-[clamp(2.1rem,5vw,4rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance"
            >
              Find Your Inspiration
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
              Explore some of our favourite lanyard designs, carefully selected to inspire your next creation.
            </p>
          </Reveal>

          <Reveal delay={0.1} className="mt-14 px-5 sm:mt-20 sm:px-8">
            <PerspectiveGallery designs={featuredDesigns} onOpen={setOpenIndex} className="py-4" />
          </Reveal>

          <Reveal delay={0.1} className="mt-14 flex justify-center px-5">
            <ArrowFillButton to="/gallery" variant="outline" className="w-full max-w-xs justify-start sm:max-w-none">
              See All Designs
            </ArrowFillButton>
          </Reveal>

          <DesignLightbox
            designs={featuredDesigns}
            index={openIndex}
            onIndexChange={setOpenIndex}
            onClose={() => setOpenIndex(null)}
          />
        </section>
      )}
    </>
  );
}
