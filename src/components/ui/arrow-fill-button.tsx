"use client";
/**
 * ArrowFillButton — JustLokal edition
 * -----------------------------------
 * Adapted from the supplied `arrow-fill-button.tsx` (Hyperiux Vault).
 *
 * Kept from the original:
 *  - the arrow "chip" on the right that expands to fill the whole button on hover
 *  - a clipped duplicate label that reveals the fill colour as the chip grows
 *  - the two-arrow swap (one travels out, one travels in) on the same easing curve
 *  - the touch "pressed" state: on touch screens the fill plays on tap
 *  - transitions are only enabled after first paint; motion-reduce disables them
 *
 * Changed for JustLokal:
 *  - squared editorial shape instead of a pill (3px radius, square chip)
 *  - fixed rem sizing instead of vw units, so it reads the same on every screen
 *  - renders a router <Link> (`to`) or a <button> (`onClick`)
 *  - arrow can point right or down (for "scroll to" actions)
 *  - keyboard focus plays the same fill as hover, plus a focus ring
 *  - a subtle magnetic pull toward the pointer, using the same rAF easing loop
 *    as `perspective-gallery.tsx` (eases 10% per frame, sleeps when settled)
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

const ANIMATION_DURATION_MS = 450;
const MAX_PULL = 5; // px

type Variant = "solid" | "outline";

interface OwnProps {
  children: ReactNode;
  /** solid: black → JustLokal red. outline: hairline frame → black. */
  variant?: Variant;
  direction?: "right" | "down";
  className?: string;
}

export type ArrowFillButtonProps = OwnProps &
  ({ to: string; onClick?: never } | { to?: never; onClick: () => void });

const ease = "ease-[cubic-bezier(0.785,0.135,0.15,0.86)]";

export function ArrowFillButton({
  children,
  variant = "solid",
  direction = "right",
  className,
  ...rest
}: ArrowFillButtonProps) {
  const [isReady, setIsReady] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const releaseTimeout = useRef<number | null>(null);

  const node = useRef<HTMLElement | null>(null);
  const pos = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const raf = useRef(0);

  // Enable transitions only after first paint (prevents a flash of animation on load).
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(
    () => () => {
      if (releaseTimeout.current) clearTimeout(releaseTimeout.current);
      cancelAnimationFrame(raf.current);
    },
    [],
  );

  // Magnetic pull — same easing loop as PerspectiveGallery.
  const tick = useCallback(() => {
    const step = () => {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const p = pos.current;
      const t = target.current;
      const settled = reduce || (Math.abs(t.x - p.x) < 0.05 && Math.abs(t.y - p.y) < 0.05);
      p.x = settled ? t.x : p.x + (t.x - p.x) * 0.1;
      p.y = settled ? t.y : p.y + (t.y - p.y) * 0.1;
      if (node.current) node.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      raf.current = settled ? 0 : requestAnimationFrame(step);
    };
    step();
  }, []);

  const wake = () => {
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    target.current = {
      x: ((e.clientX - r.left) / r.width - 0.5) * MAX_PULL * 2,
      y: ((e.clientY - r.top) / r.height - 0.5) * MAX_PULL,
    };
    wake();
  };

  const onPointerLeave = () => {
    target.current = { x: 0, y: 0 };
    wake();
  };

  // Touch: play the fill on tap, release after the animation (from the original).
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse") return;
    if (releaseTimeout.current) clearTimeout(releaseTimeout.current);
    setIsPressed(true);
  };
  const release = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse") return;
    if (releaseTimeout.current) clearTimeout(releaseTimeout.current);
    releaseTimeout.current = window.setTimeout(() => {
      setIsPressed(false);
      releaseTimeout.current = null;
    }, ANIMATION_DURATION_MS);
  };

  const solid = variant === "solid";
  const Arrow = direction === "down" ? ArrowDown : ArrowRight;
  const anim = isReady ? `transition-all duration-[450ms] ${ease} motion-reduce:transition-none` : "";
  // Tailwind needs literal class names, so each state (hover / keyboard focus / touch press) is spelled out.
  const arrowIn =
    direction === "down"
      ? "-translate-y-[170%] scale-0 group-hover:translate-y-0 group-hover:scale-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-data-[pressed=true]:translate-y-0 group-data-[pressed=true]:scale-100"
      : "-translate-x-[170%] scale-0 group-hover:translate-x-0 group-hover:scale-100 group-focus-visible:translate-x-0 group-focus-visible:scale-100 group-data-[pressed=true]:translate-x-0 group-data-[pressed=true]:scale-100";
  const arrowOut =
    direction === "down"
      ? "group-hover:translate-y-[170%] group-hover:scale-0 group-focus-visible:translate-y-[170%] group-focus-visible:scale-0 group-data-[pressed=true]:translate-y-[170%] group-data-[pressed=true]:scale-0"
      : "group-hover:translate-x-[170%] group-hover:scale-0 group-focus-visible:translate-x-[170%] group-focus-visible:scale-0 group-data-[pressed=true]:translate-x-[170%] group-data-[pressed=true]:scale-0";
  const chipOn =
    "group-hover:inset-0 group-hover:rounded-[3px] group-focus-visible:inset-0 group-focus-visible:rounded-[3px] group-data-[pressed=true]:inset-0 group-data-[pressed=true]:rounded-[3px]";
  const labelOn =
    "group-hover:[clip-path:inset(0_0_0_0)] group-focus-visible:[clip-path:inset(0_0_0_0)] group-data-[pressed=true]:[clip-path:inset(0_0_0_0)]";

  const classes = cn(
    "group relative isolate inline-flex h-14 w-full items-center overflow-hidden rounded-[3px] pr-[calc(var(--chip)+var(--chip-gap)+1.5rem)] pl-6 text-[15px] leading-none font-semibold tracking-[-0.01em] whitespace-nowrap outline-none select-none sm:w-fit sm:pl-7",
    "[--chip-gap:0.5rem] [--chip:2.5rem] [--chip-inset-y:calc((100%-var(--chip))/2)] [-webkit-tap-highlight-color:transparent] will-change-transform",
    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
    "transition-[scale] duration-150 active:scale-[0.98]",
    solid
      ? "bg-foreground text-background [--fill:var(--color-brand)] [--fill-text:#fff]"
      : "bg-transparent text-foreground ring-1 ring-foreground/20 ring-inset [--fill:var(--color-foreground)] [--fill-text:var(--color-background)]",
    className,
  );

  const inner = (
    <>
      <span className="relative z-1">{children}</span>

      {/* The chip: grows from the arrow cell to cover the whole button */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute z-2 rounded-[2px] bg-(--fill) inset-[var(--chip-inset-y)_var(--chip-gap)_var(--chip-inset-y)_calc(100%-var(--chip-gap)-var(--chip))]",
          anim,
          chipOn,
        )}
      />

      {/* Duplicate label, revealed in the fill colour as the chip expands */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 z-2 flex items-center pr-[calc(var(--chip)+var(--chip-gap)+1.5rem)] pl-6 text-(--fill-text) sm:pl-7",
          "[clip-path:inset(var(--chip-inset-y)_var(--chip-gap)_var(--chip-inset-y)_calc(100%-var(--chip-gap)-var(--chip)))]",
          anim,
          labelOn,
        )}
      >
        {children}
      </span>

      {/* Arrow cell */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-(--chip-gap) z-3 grid size-(--chip) -translate-y-1/2 place-items-center overflow-hidden text-(--fill-text)"
      >
        <Arrow className={cn("absolute size-4", anim, arrowIn)} strokeWidth={1.8} />
        <Arrow className={cn("absolute size-4", anim, arrowOut)} strokeWidth={1.8} />
      </span>
    </>
  );

  const shared = {
    className: classes,
    "data-pressed": isPressed ? "true" : "false",
    onPointerMove,
    onPointerLeave,
    onPointerDown,
    onPointerUp: release,
    onPointerCancel: release,
  };

  if (rest.to) {
    return (
      <Link {...shared} to={rest.to} ref={(n) => void (node.current = n)}>
        {inner}
      </Link>
    );
  }
  return (
    <button {...shared} type="button" onClick={rest.onClick} ref={(n) => void (node.current = n)}>
      {inner}
    </button>
  );
}

export default ArrowFillButton;
