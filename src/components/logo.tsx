import { asset } from "@/lib/images";
import { cn } from "@/lib/utils";

/** The official JustLokal wordmark. Replace /public/logo/justlokal-logo.png to update it. */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src={asset("/logo/justlokal-logo.png")}
      alt="JustLokal"
      width={401}
      height={60}
      className={cn("h-5 w-auto sm:h-6", className)}
    />
  );
}
