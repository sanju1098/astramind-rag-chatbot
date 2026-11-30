import { readdir, lstat, rm } from "node:fs/promises";

import { tmpdir } from "node:os";

import { join } from "node:path";

import { sql } from "drizzle-orm";

import { db } from "./db-config";

import { MAINTENANCE_CONFIG } from "./maintenance-config";

import { WORKER_CONFIG } from "./worker-config";

type TempCleanupResult = {
  scannedDirectories: number;

  removedDirectories: number;

  skippedDirectories: number;
};

const DIRECTORY_PATTERN =
  /^astramind-pdf-(\d+)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-[a-zA-Z0-9]+$/i;

// Check whether a processing attempt
// still owns its job.

async function hasActiveLease(
  fileId: number,

  leaseToken: string,
): Promise<boolean> {
  const result = await db.execute(sql`
    SELECT id

    FROM files

    WHERE id = ${fileId}
      AND lease_token = ${leaseToken}
      AND status = 'processing'
      AND deleted_at IS NULL
      AND lease_expires_at > NOW()

    LIMIT 1
  `);

  return result.rows.length > 0;
}

export async function cleanupTemporaryDirectories(): Promise<TempCleanupResult> {
  const result: TempCleanupResult = {
    scannedDirectories: 0,

    removedDirectories: 0,

    skippedDirectories: 0,
  };

  const temporaryRoot = tmpdir();

  const entries = await readdir(temporaryRoot, {
    withFileTypes: true,
  });

  const now = Date.now();

  for (const entry of entries) {
    if (!entry.name.startsWith(WORKER_CONFIG.TEMP_DIRECTORY_PREFIX)) {
      continue;
    }

    if (!entry.isDirectory() || entry.isSymbolicLink()) {
      continue;
    }

    result.scannedDirectories++;

    const match = DIRECTORY_PATTERN.exec(entry.name);

    // Skip older directory names that do not
    // contain a file ID and lease token.

    if (!match) {
      result.skippedDirectories++;

      continue;
    }

    const fileId = Number(match[1]);

    const leaseToken = match[2];

    if (!Number.isSafeInteger(fileId) || fileId <= 0) {
      result.skippedDirectories++;

      continue;
    }

    const directoryPath = join(
      temporaryRoot,

      entry.name,
    );

    try {
      const stats = await lstat(directoryPath);

      if (!stats.isDirectory() || stats.isSymbolicLink()) {
        result.skippedDirectories++;

        continue;
      }

      const age = now - Math.max(stats.mtimeMs, stats.ctimeMs);

      if (age < MAINTENANCE_CONFIG.TEMP_FILE_RETENTION_MS) {
        result.skippedDirectories++;

        continue;
      }

      const active = await hasActiveLease(
        fileId,

        leaseToken,
      );

      if (active) {
        result.skippedDirectories++;

        continue;
      }

      await rm(directoryPath, {
        recursive: true,

        force: true,
      });

      result.removedDirectories++;

      console.log(`[Temp cleanup] Removed ${entry.name}`);
    } catch (error) {
      // If database ownership cannot be
      // verified, do not delete the directory.

      result.skippedDirectories++;

      console.error(`[Temp cleanup] Unable to cleanup ${entry.name}:`, error);
    }
  }

  return result;
}
