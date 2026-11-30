"use client";

import {
  CircleAlert,
  CircleCheck,
  Clock,
  CloudUpload,
  Loader2,
} from "lucide-react";

import type { FileStatus } from "@/lib/db-schema";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";

type FileStatusProps = {
  status: FileStatus;
  progress: number;
  processedChunks: number;
  chunkCount: number;
  errorMessage?: string | null;
};

export function FileStatusBadge({
  status,
  progress,
  processedChunks,
  chunkCount,
  errorMessage,
}: FileStatusProps) {
  switch (status) {
    case "uploading":
      return (
        <Badge variant="secondary" className="gap-1">
          <CloudUpload className="size-3" />
          Uploading
        </Badge>
      );

    case "queued":
      return (
        <Badge variant="outline" className="gap-1">
          <Clock className="size-3" />
          Queued
        </Badge>
      );

    case "processing":
      return (
        <div className="min-w-32 space-y-2">
          <Badge
            variant="outline"
            className="gap-1 border-amber-500/30
              bg-amber-500/10 text-amber-600
              dark:text-amber-400"
          >
            <Loader2 className="size-3 animate-spin" />
            Processing
          </Badge>

          <Progress
            value={progress}
            aria-label="PDF processing progress"
            className="h-1.5"
          />

          <div
            className="flex flex-wrap items-center
            justify-between gap-1 text-xs
            text-muted-foreground"
          >
            <span>{progress}%</span>

            {chunkCount > 0 && (
              <span>
                {processedChunks}/{chunkCount} chunks
              </span>
            )}
          </div>
        </div>
      );

    case "completed":
      return (
        <Badge
          variant="outline"
          className="gap-1 border-emerald-500/30
            bg-emerald-500/10 text-emerald-600
            dark:text-emerald-400"
        >
          <CircleCheck className="size-3" />
          Successful
        </Badge>
      );

    case "failed":
      return (
        <div className="max-w-52 space-y-1">
          <Badge variant="destructive" className="gap-1">
            <CircleAlert className="size-3" />
            Failed
          </Badge>

          {errorMessage && (
            <p className="text-xs text-muted-foreground">{errorMessage}</p>
          )}
        </div>
      );

    default:
      return <Badge variant="secondary">Unknown</Badge>;
  }
}
