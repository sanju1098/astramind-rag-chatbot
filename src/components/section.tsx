import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type SectionProps = ComponentProps<"section"> & { innerClassName?: string };

export function Section({
  children,
  className,
  innerClassName,
  ...props
}: SectionProps) {
  return (
    <section className={className} {...props}>
      <div
        className={cn(
          "container mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8",
          innerClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}
