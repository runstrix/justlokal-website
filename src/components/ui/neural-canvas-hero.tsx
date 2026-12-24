"use client";
/**
 * NeuralCanvasHero — JustLokal edition
 * ------------------------------------
 * Adapted from the supplied `neural-canvas-hero.tsx`.
 *
 * Kept: the `neural-canvas` "manifold" scene — slow, flowing contour lines
 * (the wave effect) with particles drifting along them, the text-protection
 * that softens lines behind the headline, and the pointer interaction.
 *
 * Changed for JustLokal:
 *  - uses the lightweight `neural-canvas/core` build (canvas only, no
 *    settings pill, scene tabs or "How it works" popup)
 *  - only the wave scene; the demo's AI headlines, kicker and tabs are removed,
 *    so the page's own hero content is passed in as `children`
 *  - white theme with JustLokal colours: grey lines, near-black and brand-red accents
 *  - the waves fade out towards the bottom so the hero blends into the page
 *  - honours prefers-reduced-motion (draws one still frame)
 */
import { useEffect, useRef, type ReactNode } from "react";
import { createManifoldCore } from "neural-canvas/core";

import { cn } from "@/lib/utils";

export interface NeuralCanvasHeroProps {
  children?: ReactNode;
  className?: string;
  /** Overall strength of the wave lines (0–1). */
  intensity?: number;
  /** Animation speed multiplier. */
  speed?: number;
  /** Elements whose area the lines should fade behind, for readability. */
  protectSelectors?: string[];
  /** id of the heading that names this section (accessibility). */
  labelledBy?: string;
}

const COLORS = {
  light: { primary: "#111111", accent: "#ec2028", line: "#9a9a96" },
  dark: { primary: "#f2f2ef", accent: "#ec2028", line: "#5c5c58" },
};

export function NeuralCanvasHero({
  children,
  className,
  intensity = 0.85,
  speed = 0.8,
  protectSelectors = ["h1", "p"],
  labelledBy,
}: NeuralCanvasHeroProps) {
  const host = useRef<HTMLElement>(null);
  const protectKey = protectSelectors.join(",");

  useEffect(() => {
    if (!host.current) return;
    const dark = document.documentElement.classList.contains("dark");
    const sim = createManifoldCore(host.current, {
      mode: "manifold",
      theme: dark ? "dark" : "light",
      colors: dark ? COLORS.dark : COLORS.light,
      contourOpacity: intensity,
      speed,
      protectSelectors: protectKey.split(","),
      protectStrength: 0.15,
      protectPadding: 40,
      storageKey: false,
      reducedMotion: "auto",
    });
    // Soften the top edge under the header and fade out at the bottom,
    // so the hero melts into the white page.
    const fade = "linear-gradient(to bottom, transparent 0%, #000 14%, #000 62%, transparent 100%)";
    sim.canvas.style.maskImage = fade;
    sim.canvas.style.webkitMaskImage = fade;
    // Follow light / dark theme switches.
    const observer = new MutationObserver(() => {
      const d = document.documentElement.classList.contains("dark");
      sim.setCoreOptions({ theme: d ? "dark" : "light", colors: d ? COLORS.dark : COLORS.light });
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
      sim.destroy();
    };
  }, [intensity, speed, protectKey]);

  return (
    <section ref={host} aria-labelledby={labelledBy} className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div className="relative z-1">{children}</div>
    </section>
  );
}

export default NeuralCanvasHero;
