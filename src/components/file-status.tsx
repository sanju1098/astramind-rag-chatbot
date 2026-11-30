"use client";

import {
  CircleAlert,
  CircleCheck,
  Clock,
  CloudUpload,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

import type { FileStatus } from "@/lib/db-schema";
import { isDevelopment } from "@/lib/utils";

type FileStatusProps = {
  status: FileStatus;

  progress: number;

  processedChunks: number;

  chunkCount: number;

  errorMessage?: string | null;

  attemptCount?: number;

  maxAttempts?: number;

  nextRetryAt?: Date | null;
  dataPurgedAt?: Date | null;
};

export function FileStatusBadge({
  status,
  progress,
  processedChunks,
  chunkCount,
  errorMessage,
  attemptCount = 0,
  maxAttempts = 3,
  nextRetryAt,
  dataPurgedAt,
}: FileStatusProps) {
  switch (status) {
    case "uploading":
      return (
        <Badge variant="secondary" className="gap-1">
          <CloudUpload className="size-3" />
          Uploading
        </Badge>
      );

    case "queued": {
      const isRetry = attemptCount > 0 || progress > 0;

      return (
        <div className="min-w-32 space-y-1">
          <Badge variant="outline" className="gap-1">
            {isRetry ? (
              <RefreshCw className="size-3" />
            ) : (
              <Clock className="size-3" />
            )}

            {isRetry ? "Retry scheduled" : "Queued"}
          </Badge>

          {isRetry && (
            <p className="text-xs text-muted-foreground">
              Next attempt: {Math.min(attemptCount + 1, maxAttempts)}/
              {maxAttempts}
            </p>
          )}

          {progress > 0 && (
            <div className="space-y-1">
              <Progress
                value={progress}
                className="h-1.5"
                aria-label="Saved processing progress"
              />

              <p className="text-xs text-muted-foreground">{progress}% saved</p>

              {chunkCount > 0 && (
                <p className="text-xs text-muted-foreground">
                  {processedChunks}/{chunkCount} embeddings saved check
                </p>
              )}
            </div>
          )}

          {nextRetryAt && (
            <p className="text-xs text-muted-foreground">
              Available after {new Date(nextRetryAt).toLocaleTimeString()}
            </p>
          )}
        </div>
      );
    }

    case "processing":
      return (
        <div className="min-w-32 space-y-2">
          <Badge
            variant="outline"
            className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
          >
            <Loader2 className="size-3 animate-spin" />
            Processing
          </Badge>

          <Progress
            value={progress}
            aria-label="PDF processing progress"
            className="h-1.5"
          />

          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
            <span>{progress}%</span>

            {chunkCount > 0 && (
              <span>
                {processedChunks}/{chunkCount} chunks
              </span>
            )}
          </div>

          {attemptCount > 0 && (
            <p className="text-xs text-muted-foreground">
              Attempt {attemptCount}/{maxAttempts}
            </p>
          )}
        </div>
      );

    case "completed":
      return (
        <Badge
          variant="outline"
          className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        >
          <CircleCheck className="size-3" />
          Successful
        </Badge>
      );

    case "failed":
      return (
        <div className="max-w-52 space-y-2">
          <Badge variant="destructive" className="gap-1">
            <CircleAlert className="size-3" />

            {dataPurgedAt ? "Expired" : "Failed"}
          </Badge>

          {isDevelopment && errorMessage && (
            <p className="text-xs text-muted-foreground">{errorMessage}</p>
          )}

          {isDevelopment && !dataPurgedAt && progress > 0 && (
            <div className="space-y-1">
              <Progress
                value={progress}
                className="h-1.5"
                aria-label="Saved processing progress"
              />

              <p className="text-xs text-muted-foreground">{progress}% saved</p>

              {chunkCount > 0 && (
                <p className="text-xs text-muted-foreground">
                  {processedChunks}/{chunkCount} embeddings saved
                </p>
              )}
            </div>
          )}

          {isDevelopment &&
            (dataPurgedAt ? (
              <p className="text-xs text-muted-foreground">
                Upload the PDF again to restart processing.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Saved processing data is retained for up to 7 days after
                failure.
              </p>
            ))}

          {isDevelopment && !dataPurgedAt && attemptCount > 0 && (
            <p className="text-xs text-muted-foreground">
              Attempts: {attemptCount}/{maxAttempts}
            </p>
          )}
        </div>
      );

    default:
      return <Badge variant="secondary">Unknown</Badge>;
  }
}
