import { sql } from "drizzle-orm";
import { db } from "./db-config";
import { MAINTENANCE_CONFIG } from "./maintenance-config";
import { sleep } from "./worker-config";

type CleanupResult = {
  affectedFiles: number;
  removedParts: number;
  removedDocuments: number;
};

type CleanupTask = {
  name: string;
  execute: () => Promise<CleanupResult>;
};

function parseCleanupResult(
  row: Record<string, unknown> | undefined,
): CleanupResult {
  return {
    affectedFiles: Number(row?.affected_files ?? 0),
    removedParts: Number(row?.removed_parts ?? 0),
    removedDocuments: Number(row?.removed_documents ?? 0),
  };
}

// Cleanup abandoned uploads
export async function cleanupAbandonedUploads(): Promise<CleanupResult> {
  const result = await db.execute(sql`
    WITH expired_uploads AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE status = 'uploading'
        AND deleted_at IS NULL
        AND data_purged_at IS NULL
        AND last_upload_activity_at <=
          NOW() - (
            ${MAINTENANCE_CONFIG.ABANDONED_UPLOAD_RETENTION_MS}
            * INTERVAL '1 millisecond'
          )
      ORDER BY last_upload_activity_at
      LIMIT ${MAINTENANCE_CONFIG.CLEANUP_BATCH_SIZE}
      FOR UPDATE SKIP LOCKED
    ),
    expired_files AS (
      UPDATE files AS f
      SET
        status = 'failed',
        progress = 0,
        chunk_count = 0,
        processed_chunks = 0,
        chunks_prepared = FALSE,
        worker_id = NULL,
        lease_token = NULL,
        heartbeat_at = NULL,
        lease_expires_at = NULL,
        next_retry_at = NULL,
        data_purged_at = NOW(),
        error_message = 'Upload expired. Please upload the PDF again.',
        last_error = 'Abandoned upload retention expired.',
        processing_completed_at = NOW(),
        updated_at = NOW()
      FROM expired_uploads
      WHERE f.id = expired_uploads.id
      RETURNING f.id
    ),
    removed_parts AS (
      DELETE FROM file_upload_parts
      WHERE file_id IN (
        SELECT id
        FROM expired_files
      )
      RETURNING file_id
    ),
    removed_documents AS (
      DELETE FROM documents
      WHERE file_id IN (
        SELECT id
        FROM expired_files
      )
      RETURNING id
    )

    SELECT
      (
        SELECT COUNT(*)
        FROM expired_files
      ) AS affected_files,
      (
        SELECT COUNT(*)
        FROM removed_parts
      ) AS removed_parts,
      (
        SELECT COUNT(*)
        FROM removed_documents
      ) AS removed_documents
  `);
  return parseCleanupResult(result.rows[0]);
}

// Cleanup expired failed documents
export async function cleanupFailedFiles(): Promise<CleanupResult> {
  const result = await db.execute(sql`
    WITH expired_files AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE status = 'failed'
        AND deleted_at IS NULL
        AND data_purged_at IS NULL
        AND updated_at <=
          NOW() - (
            ${MAINTENANCE_CONFIG.FAILED_FILE_RETENTION_MS}
            * INTERVAL '1 millisecond'
          )
      ORDER BY updated_at
      LIMIT ${MAINTENANCE_CONFIG.CLEANUP_BATCH_SIZE}
      FOR UPDATE SKIP LOCKED
    ),
    purged_files AS (
      UPDATE files AS f
      SET
        data_purged_at = NOW(),
        chunks_prepared = FALSE,
        progress = 0,
        chunk_count = 0,
        processed_chunks = 0,
        next_retry_at = NULL,
        worker_id = NULL,
        lease_token = NULL,
        heartbeat_at = NULL,
        lease_expires_at = NULL,
        error_message = 'Saved processing data has expired. Please upload the PDF again.',
        updated_at = NOW()
      FROM expired_files
      WHERE f.id = expired_files.id
      RETURNING f.id
    ),
    removed_parts AS (
      DELETE FROM file_upload_parts
      WHERE file_id IN (
        SELECT id
        FROM purged_files
      )
      RETURNING file_id
    ),

    removed_documents AS (
      DELETE FROM documents
      WHERE file_id IN (
        SELECT id
        FROM purged_files
      )
      RETURNING id
    )

    SELECT
      (
        SELECT COUNT(*)
        FROM purged_files
      ) AS affected_files,

      (
        SELECT COUNT(*)
        FROM removed_parts
      ) AS removed_parts,

      (
        SELECT COUNT(*)
        FROM removed_documents
      ) AS removed_documents
  `);
  return parseCleanupResult(result.rows[0]);
}

// Permanently delete expired soft-deleted files
export async function cleanupSoftDeletedFiles(): Promise<CleanupResult> {
  const result = await db.execute(sql`
    WITH expired_files AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE deleted_at IS NOT NULL
        AND deleted_at <=
          NOW() - (
            ${MAINTENANCE_CONFIG.SOFT_DELETED_RETENTION_MS}
            * INTERVAL '1 millisecond'
          )
      ORDER BY deleted_at
      LIMIT ${MAINTENANCE_CONFIG.CLEANUP_BATCH_SIZE}
      FOR UPDATE SKIP LOCKED
    ),

    related_counts AS MATERIALIZED (
      SELECT
        (
          SELECT COUNT(*)
          FROM file_upload_parts
          WHERE file_id IN (
            SELECT id
            FROM expired_files
          )
        ) AS removed_parts,

        (
          SELECT COUNT(*)
          FROM documents
          WHERE file_id IN (
            SELECT id
            FROM expired_files
          )
        ) AS removed_documents
    ),

    deleted_files AS (
      DELETE FROM files
      WHERE id IN (
        SELECT id
        FROM expired_files
      )

      RETURNING id
    )

    SELECT
      (
        SELECT COUNT(*)
        FROM deleted_files
      ) AS affected_files,
      related_counts.removed_parts,
      related_counts.removed_documents
    FROM related_counts
  `);

  return parseCleanupResult(result.rows[0]);
}

// Cleanup leftover binary parts belonging to completed PDFs
export async function cleanupCompletedUploadParts(): Promise<CleanupResult> {
  const result = await db.execute(sql`
    WITH completed_files AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE status = 'completed'
        AND EXISTS (
          SELECT 1
          FROM file_upload_parts
          WHERE file_id = files.id
        )
      ORDER BY id
      LIMIT ${MAINTENANCE_CONFIG.CLEANUP_BATCH_SIZE}
      FOR UPDATE SKIP LOCKED
    ),

    removed_parts AS (
      DELETE FROM file_upload_parts
      WHERE file_id IN (
        SELECT id
        FROM completed_files
      )
      RETURNING file_id
    )

    SELECT
      (
        SELECT COUNT(DISTINCT file_id)
        FROM removed_parts
      ) AS affected_files,

      (
        SELECT COUNT(*)
        FROM removed_parts
      ) AS removed_parts,

      0 AS removed_documents
  `);

  return parseCleanupResult(result.rows[0]);
}

// Run a maintenance task in bounded batches
async function runCleanupTask(task: CleanupTask): Promise<CleanupResult> {
  const totals: CleanupResult = {
    affectedFiles: 0,
    removedParts: 0,
    removedDocuments: 0,
  };

  for (
    let batch = 0;
    batch < MAINTENANCE_CONFIG.MAX_BATCHES_PER_TASK;
    batch++
  ) {
    const result = await task.execute();
    totals.affectedFiles += result.affectedFiles;
    totals.removedParts += result.removedParts;
    totals.removedDocuments += result.removedDocuments;
    if (result.affectedFiles < MAINTENANCE_CONFIG.CLEANUP_BATCH_SIZE) {
      break;
    }
    await sleep(MAINTENANCE_CONFIG.BATCH_DELAY_MS);
  }
  console.log(`[Maintenance] ${task.name}:`, totals);
  return totals;
}

// Main database maintenance operation
export async function runDatabaseMaintenance() {
  const tasks: CleanupTask[] = [
    {
      name: "Abandoned uploads",
      execute: cleanupAbandonedUploads,
    },
    {
      name: "Expired failed files",
      execute: cleanupFailedFiles,
    },
    {
      name: "Expired soft-deleted files",
      execute: cleanupSoftDeletedFiles,
    },
    {
      name: "Completed PDF upload parts",
      execute: cleanupCompletedUploadParts,
    },
  ];

  const totals: CleanupResult = {
    affectedFiles: 0,
    removedParts: 0,
    removedDocuments: 0,
  };

  let failedTasks = 0;
  for (const task of tasks) {
    try {
      const result = await runCleanupTask(task);
      totals.affectedFiles += result.affectedFiles;
      totals.removedParts += result.removedParts;
      totals.removedDocuments += result.removedDocuments;
    } catch (error) {
      failedTasks++;
      console.error(`[Maintenance] ${task.name} failed:`, error);
    }
  }

  let securityCleanup = {
    removedSessions: 0,
    removedVerifications: 0,
    removedRateLimits: 0,
  };

  try {
    securityCleanup = await cleanupSecurityRecords();
    console.log("[Maintenance] Security cleanup:", securityCleanup);
  } catch (error) {
    failedTasks++;
    console.error("[Maintenance] Security cleanup failed:", error);
  }

  return {
    ...totals,
    ...securityCleanup,
    failedTasks,
  };
}

export async function cleanupSecurityRecords() {
  const result = await db.execute(sql`
    WITH expired_sessions AS (
      DELETE FROM "session"

      WHERE expires_at <= NOW()

      RETURNING id
    ),

    expired_verifications AS (
      DELETE FROM verification

      WHERE expires_at <= NOW()

      RETURNING id
    ),

    expired_rate_limits AS (
      DELETE FROM rate_limits

      WHERE reset_at <= NOW()

      RETURNING key
    )

    SELECT
      (
        SELECT COUNT(*)
        FROM expired_sessions
      ) AS removed_sessions,

      (
        SELECT COUNT(*)
        FROM expired_verifications
      ) AS removed_verifications,

      (
        SELECT COUNT(*)
        FROM expired_rate_limits
      ) AS removed_rate_limits
  `);
  const row = result.rows[0];
  return {
    removedSessions: Number(row?.removed_sessions ?? 0),
    removedVerifications: Number(row?.removed_verifications ?? 0),
    removedRateLimits: Number(row?.removed_rate_limits ?? 0),
  };
}
