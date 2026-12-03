import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  onClick?: () => void;
}

export function BrandLogo({ className, onClick }: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label="AstraMind home"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-sm",
        "font-display text-2xl font-medium tracking-tight",
        className,
      )}
    >
      <Image
        src="/icon.svg"
        alt=""
        width={36}
        height={36}
        className="size-9 shrink-0"
        unoptimized
      />

      <span>
        <span className="text-foreground">Astra</span>
        <span className="text-primary">Mind</span>
      </span>
    </Link>
  );
}
