"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { UserMenu } from "../user-menu";

const navigation = [
  { name: "Home", href: "/" },
  { name: "Chat", href: "/chat" },
  { name: "Upload", href: "/upload" },
  { name: "About Us", href: "/about" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        document.getElementById("mobile-nav-toggle")?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-header-bg">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-6">
          <Link
            href="/"
            aria-label="AstraMind home"
            onClick={() => setOpen(false)}
            className="shrink-0 rounded-sm font-display text-2xl font-medium tracking-tight"
          >
            <span className="text-foreground">Astra</span>
            <span className="text-primary">Mind</span>
          </Link>

          <div className="hidden h-full items-center gap-6 md:flex">
            <nav
              aria-label="Main navigation"
              className="flex h-full items-center gap-6"
            >
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-full items-center text-sm font-medium transition-colors",
                      "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5",
                      "after:rounded-t-full after:transition-colors",
                      active
                        ? "text-foreground after:bg-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div aria-hidden="true" className="h-6 w-px bg-border" />
            <UserMenu />
          </div>

          <div className="flex items-center gap-3 md:hidden">
            <UserMenu />
            <Button
              id="mobile-nav-toggle"
              type="button"
              variant="ghost"
              size="icon"
              aria-label={
                open ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((previous) => !previous)}
              className="size-9 text-muted-foreground hover:text-foreground"
            >
              {open ? (
                <X aria-hidden="true" className="size-5" />
              ) : (
                <Menu aria-hidden="true" className="size-5" />
              )}
            </Button>
          </div>
        </div>

        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          hidden={!open}
          className="space-y-1 border-t border-border py-3 md:hidden"
        >
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
