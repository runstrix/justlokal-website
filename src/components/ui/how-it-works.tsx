/**
 * HowItWorks
 * ----------
 * Adapted from the supplied `how-it-works-01.tsx`.
 *
 * Kept: the section / eyebrow / heading / ordered-list structure and the
 * `steps` data array (edit the copy there).
 * Changed for JustLokal's editorial direction: no rounded cards, icons or
 * monospace; large light step numbers over a hairline rule that draws in on
 * scroll; left-aligned heading; steps reveal one after another.
 */
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

export interface HowItWorksStep {
  n: string;
  title: string;
  body: string;
}

const defaultSteps: HowItWorksStep[] = [
  {
    n: "01",
    title: "Pick Your Design",
    body: "Browse our collection of lanyard designs and let us know which one catches your eye.",
  },
  {
    n: "02",
    title: "Choose Your Accessories",
    body: "Choose from our range of hooks and attachments to complete your lanyard.",
  },
  {
    n: "03",
    title: "Sit Back & Relax",
    body: "We'll take care of the rest. Just sit back and wait for your custom lanyards to arrive!",
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function HowItWorks({
  eyebrow = "How it works",
  title = "From catalogue to your custom lanyards in just three simple steps.",
  steps = defaultSteps,
  className,
}: {
  eyebrow?: string;
  title?: string;
  steps?: HowItWorksStep[];
  className?: string;
}) {
  return (
    <section aria-labelledby="how-it-works-title" className={cn("bg-background", className)}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ duration: 0.7, ease }}
        >
          <p className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
            {eyebrow}
          </p>
          <h2
            id="how-it-works-title"
            className="mt-6 max-w-[20ch] text-[clamp(2rem,4.6vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance"
          >
            {title}
          </h2>
        </motion.div>

        <ol className="mt-14 grid gap-y-14 sm:mt-20 md:grid-cols-3 md:gap-x-10 lg:gap-x-16">
          {steps.map((s, i) => (
            <motion.li
              key={s.n}
              className="relative pt-8 sm:pt-10"
              initial="hidden"
              whileInView="shown"
              viewport={{ once: true, margin: "0px 0px -8% 0px" }}
              transition={{ staggerChildren: 0.08, delayChildren: i * 0.12 }}
            >
              {/* Hairline that draws in from the left */}
              <motion.span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px origin-left bg-foreground/15"
                variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
                transition={{ duration: 1, ease }}
              />
              <motion.span
                aria-hidden="true"
                className="absolute top-0 left-0 h-px w-10 origin-left bg-brand"
                variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
                transition={{ duration: 0.8, ease, delay: 0.2 }}
              />
              <motion.span
                aria-hidden="true"
                className="block text-[clamp(3.5rem,7vw,6.25rem)] leading-[0.85] font-extralight tracking-[-0.06em] text-foreground tabular-nums"
                variants={{ hidden: { opacity: 0, y: 20 }, shown: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.8, ease }}
              >
                {s.n}
              </motion.span>
              <motion.div
                variants={{ hidden: { opacity: 0, y: 14 }, shown: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.7, ease }}
              >
                <h3 className="mt-8 text-lg font-semibold tracking-[-0.02em] sm:mt-10 sm:text-xl">
                  <span className="sr-only">Step {i + 1}: </span>
                  {s.title}
                </h3>
                <p className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base">
                  {s.body}
                </p>
              </motion.div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorks;
