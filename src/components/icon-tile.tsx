import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type IconTileProps = { icon: LucideIcon; className?: string };

export function IconTile({ icon: Icon, className }: IconTileProps) {
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground transition-colors group-hover:text-foreground",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
    </span>
  );
}
