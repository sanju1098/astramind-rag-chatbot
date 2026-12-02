"use client";

import {
  ArrowUp,
  Asterisk,
  FileText,
  MessageSquare,
  Paperclip,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { demos } from "@/content";
import { useTypewriter } from "@/hooks/useTypewriter";
import { cn } from "@/lib/utils";

export function ChatDemo() {
  const [index, setIndex] = useState(0);
  const demo = demos[index];
  const answer = useTypewriter(demo.a);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <MessageSquare
            aria-hidden="true"
            className="size-4 text-primary"
            strokeWidth={1.5}
          />
          <span className="text-sm font-medium">AstraMind</span>
        </div>

        <span className="text-xs text-muted-foreground">
          Example conversation
        </span>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div
          role="group"
          aria-label="Example documents"
          className="flex flex-wrap gap-2"
        >
          {demos.map((item, itemIndex) => (
            <button
              key={item.file}
              type="button"
              aria-pressed={itemIndex === index}
              onClick={() => setIndex(itemIndex)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                itemIndex === index
                  ? "border-input bg-accent text-foreground"
                  : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="space-y-5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <FileText
              aria-hidden="true"
              className="size-4 shrink-0"
              strokeWidth={1.5}
            />
            <span className="truncate">{demo.file}</span>
          </div>

          <div className="min-h-60 space-y-6">
            <div className="flex justify-end">
              <div className="max-w-[90%] rounded-lg border border-border bg-accent px-4 py-3 text-sm leading-relaxed">
                {demo.q}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Asterisk aria-hidden="true" className="size-5" />
              </div>

              <div className="min-w-0 space-y-2">
                <p className="text-sm font-medium">AstraMind</p>
                <p className="text-sm leading-relaxed text-foreground/90">
                  {answer}
                </p>
              </div>
            </div>
          </div>
        </div>

        <Link
          href="/chat"
          aria-label="Open AstraMind chat"
          className="block space-y-4 rounded-lg border border-input bg-background p-4 transition-colors hover:border-muted-foreground/50"
        >
          <p className="text-sm text-muted-foreground">
            Ask about your documents...
          </p>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <Paperclip aria-hidden="true" className="size-4" />
              Documents
            </span>

            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ArrowUp aria-hidden="true" className="size-4" />
            </span>
          </div>
        </Link>

        <p className="text-center text-xs text-muted-foreground">
          Illustrative conversation using sample documents.
        </p>
      </div>
    </div>
  );
}
