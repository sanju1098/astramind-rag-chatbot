import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  text?: string;
  align?: "left" | "center";
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  text,
  align = "left",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-10 space-y-4 lg:mb-14",
        align === "center"
          ? "mx-auto max-w-3xl text-center"
          : "max-w-3xl text-left",
        className,
      )}
    >
      {eyebrow && (
        <p className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
          {eyebrow}
        </p>
      )}

      <h2 className="font-display text-3xl font-normal leading-tight tracking-tight sm:text-4xl lg:text-5xl">
        {title}
      </h2>

      {text && (
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {text}
        </p>
      )}
    </div>
  );
}
