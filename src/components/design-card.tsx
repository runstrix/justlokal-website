import { Expand } from "lucide-react";

import { designAlt, type LanyardDesign } from "@/data/lanyard-designs";
import { designImage } from "@/lib/images";

export function DesignCard({ design, onOpen, priority = false }: {
  design: LanyardDesign;
  onOpen: () => void;
  priority?: boolean;
}) {
  const img = designImage(design.image, 960);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View ${design.name} (${design.id}) larger`}
      className="group block w-full cursor-zoom-in rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
    >
      <div className="relative aspect-square overflow-hidden rounded-sm bg-surface">
        <img
          src={img.src}
          srcSet={img.srcSet}
          sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          alt={designAlt(design)}
          width={960}
          height={960}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="size-full object-cover transition-transform duration-700 ease-out-quint group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-black/0 transition-colors duration-500 group-hover:bg-black/[0.06]"
        />
        <span
          aria-hidden="true"
          className="absolute right-3 bottom-3 hidden size-9 translate-y-1 place-items-center rounded-full bg-background/95 text-foreground opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:grid"
        >
          <Expand className="size-4" />
        </span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 sm:mt-4">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold tracking-tight sm:text-[15px]">{design.name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{design.category}</p>
        </div>
        <p className="shrink-0 pt-px text-xs font-medium tabular-nums text-muted-foreground">{design.id}</p>
      </div>
    </button>
  );
}
