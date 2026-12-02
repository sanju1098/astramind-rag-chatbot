import { LoaderCircle } from "lucide-react";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type LoaderProps = HTMLAttributes<HTMLDivElement> & {
  size?: number;
  label?: string;
};

export const Loader = ({
  className,
  size = 16,
  label = "Preparing your answer...",
  ...props
}: LoaderProps) => (
  <div
    role="status"
    aria-live="polite"
    className={cn(
      "flex items-center gap-2.5 py-2 text-sm text-muted-foreground",
      className,
    )}
    {...props}
  >
    <LoaderCircle
      size={size}
      className="shrink-0 animate-spin text-primary motion-reduce:animate-none"
      aria-hidden="true"
    />
    <span>{label}</span>
  </div>
);
