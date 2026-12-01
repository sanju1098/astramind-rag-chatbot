"use client";

import { Progress } from "@/components/ui/progress";

type StorageUsageProps = {
  usedBytes: number;
  maxBytes: number;
  fileCount: number;
  maxFiles: number;
};

function formatMB(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1);
}

export function StorageUsage({
  usedBytes,
  maxBytes,
  fileCount,
  maxFiles,
}: StorageUsageProps) {
  const percentage =
    maxBytes > 0 ? Math.min(100, Math.round((usedBytes / maxBytes) * 100)) : 0;

  return (
    <section className="space-y-3 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Document storage quota</h2>

        <span className="text-xs text-muted-foreground">
          {percentage}% used
        </span>
      </div>

      <Progress
        value={percentage}
        aria-label="Document storage quota"
        className="h-2"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {formatMB(usedBytes)} MB of {formatMB(maxBytes)} MB
        </span>

        <span>
          {fileCount}/{maxFiles} documents
        </span>
      </div>

      {percentage >= 90 && (
        <p className="text-xs text-destructive">
          Your document quota is almost full. Delete unused documents to free
          logical quota.
        </p>
      )}
    </section>
  );
}
