import { randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "./db-config";
import { files, type SelectFile } from "./db-schema";
import { getRetryDelay, WORKER_CONFIG } from "./worker-config";

export type PdfJob = SelectFile & {
  workerId: string;
  leaseToken: string;
};

type ProgressUpdate = {
  progress: number;
  processedChunks?: number;
  chunkCount?: number;
};

export class JobLeaseLostError extends Error {
  constructor(fileId: number) {
    super(`Job lease lost for file ${fileId}.`);
    this.name = "JobLeaseLostError";
  }
}

export class PermanentJobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermanentJobError";
  }
}

export function ownedJobCondition(job: PdfJob) {
  return sql`
    id = ${job.id}
    AND worker_id = ${job.workerId}
    AND lease_token = ${job.leaseToken}
    AND status = 'processing'
    AND deleted_at IS NULL
    AND lease_expires_at > NOW()
  `;
}

export async function claimNextJob(
  workerId: string,
  fileId?: number,
  leaseDurationMs: number = WORKER_CONFIG.LEASE_DURATION_MS,
): Promise<PdfJob | null> {
  const leaseToken = randomUUID();

  const [file] = await db
    .update(files)
    .set({
      status: "processing",
      workerId,
      leaseToken,
      heartbeatAt: sql`NOW()`,
      leaseExpiresAt: sql`
        NOW() +
        (
          ${leaseDurationMs}
          * INTERVAL '1 millisecond'
        )
      `,

      attemptCount: sql` ${files.attemptCount} + 1 `,
      nextRetryAt: null,
      progress: sql`
  CASE
    WHEN ${files.chunksPrepared}
    THEN ${files.progress}
    ELSE 0
  END
`,

      processedChunks: sql`
  CASE
    WHEN ${files.chunksPrepared}
    THEN ${files.processedChunks}
    ELSE 0
  END
`,

      chunkCount: sql`
  CASE
    WHEN ${files.chunksPrepared}
    THEN ${files.chunkCount}
    ELSE 0
  END
`,

      errorMessage: null,
      processingStartedAt: sql`NOW()`,
      processingCompletedAt: null,
      updatedAt: sql`NOW()`,
    })
    .where(
      and(
        eq(
          files.id,
          sql<number>`(
            SELECT id
            FROM files
            WHERE status = 'queued'
              AND deleted_at IS NULL
              AND attempt_count < max_attempts
               ${fileId !== undefined ? sql`AND id = ${fileId}` : sql``}
              AND (
                next_retry_at IS NULL
                OR next_retry_at <= NOW()
              )
            ORDER BY created_at ASC, id ASC
            LIMIT 1
            FOR UPDATE SKIP LOCKED
          )`,
        ),

        eq(files.status, "queued"),
        isNull(files.deletedAt),
      ),
    )
    .returning();

  if (!file) {
    return null;
  }

  return {
    ...file,
    workerId,
    leaseToken,
  };
}

export async function renewJobLease(
  job: PdfJob,
  leaseDurationMs: number = WORKER_CONFIG.LEASE_DURATION_MS,
): Promise<boolean> {
  const [updated] = await db
    .update(files)
    .set({
      heartbeatAt: sql`NOW()`,
      leaseExpiresAt: sql`
        NOW() +
        (
          ${leaseDurationMs}
          * INTERVAL '1 millisecond'
        )
      `,
    })
    .where(ownedJobCondition(job))
    .returning({
      id: files.id,
    });

  return Boolean(updated);
}

export async function assertJobOwnership(job: PdfJob): Promise<void> {
  const [file] = await db
    .select({
      id: files.id,
    })
    .from(files)
    .where(ownedJobCondition(job))
    .limit(1);

  if (!file) {
    throw new JobLeaseLostError(job.id);
  }
}

export async function updateJobProgress(
  job: PdfJob,
  update: ProgressUpdate,
): Promise<void> {
  const [updated] = await db
    .update(files)
    .set({
      progress: update.progress,
      ...(update.processedChunks !== undefined
        ? {
            processedChunks: update.processedChunks,
          }
        : {}),
      ...(update.chunkCount !== undefined
        ? {
            chunkCount: update.chunkCount,
          }
        : {}),
      updatedAt: sql`NOW()`,
    })
    .where(ownedJobCondition(job))
    .returning({
      id: files.id,
    });

  if (!updated) {
    throw new JobLeaseLostError(job.id);
  }
}

export async function completeJob(
  job: PdfJob,
  totalChunks: number,
): Promise<void> {
  const result = await db.execute(sql`
    WITH completed_job AS (
      UPDATE files
      SET
        status = 'completed',
        progress = 100,
        processed_chunks = ${totalChunks},
        chunk_count = ${totalChunks},

        worker_id = NULL,
        lease_token = NULL,
        heartbeat_at = NULL,
        lease_expires_at = NULL,

        next_retry_at = NULL,
        last_error = NULL,
        error_message = NULL,

        processing_completed_at = NOW(),
        updated_at = NOW()

      WHERE ${ownedJobCondition(job)}
  AND chunks_prepared = TRUE
  AND chunk_count = ${totalChunks}
  AND processed_chunks = ${totalChunks}

  AND (
    SELECT COUNT(*)
    FROM documents
    WHERE file_id = ${job.id}
  ) = ${totalChunks}

  AND NOT EXISTS (
    SELECT 1
    FROM documents
    WHERE file_id = ${job.id}
      AND embedding IS NULL
  )

RETURNING id
    ),

    removed_parts AS (
      DELETE FROM file_upload_parts
      WHERE file_id IN (
        SELECT id FROM completed_job
      )
      RETURNING file_id
    )

    SELECT id
    FROM completed_job
  `);

  if (result.rows.length === 0) {
    throw new JobLeaseLostError(job.id);
  }
}

export async function failJob(
  job: PdfJob,
  error: unknown,
): Promise<"queued" | "failed" | "lost"> {
  const errorMessage =
    error instanceof Error ? error.message : "Unknown PDF processing error.";
  const permanentFailure = error instanceof PermanentJobError;
  const shouldRetry = !permanentFailure && job.attemptCount < job.maxAttempts;
  const nextStatus = shouldRetry ? "queued" : "failed";
  const retryDelay = getRetryDelay(job.attemptCount);
  const publicMessage = shouldRetry
    ? "Processing interrupted. Saved progress will be resumed."
    : permanentFailure
      ? errorMessage
      : "PDF processing failed after the maximum attempts.";

  const nextRetryAt = shouldRetry
    ? sql`
        NOW() + (
          ${retryDelay} *
          INTERVAL '1 millisecond'
        )
      `
    : sql`NULL`;

  const completedAt = shouldRetry ? sql`NULL` : sql`NOW()`;
  const result = await db.execute(sql`
    UPDATE files
    SET
      status = ${nextStatus}::file_status,
      progress = CASE
        WHEN chunks_prepared
        THEN progress
        ELSE 0
      END,

      processed_chunks = CASE
        WHEN chunks_prepared
        THEN processed_chunks
        ELSE 0
      END,

      chunk_count = CASE
        WHEN chunks_prepared
        THEN chunk_count
        ELSE 0
      END,

      worker_id = NULL,
      lease_token = NULL,
      heartbeat_at = NULL,
      lease_expires_at = NULL,

      next_retry_at = ${nextRetryAt},
      last_error =
        ${errorMessage.slice(0, 2000)},
      error_message =
        ${publicMessage},
      processing_completed_at =
        ${completedAt},
      updated_at = NOW()
    WHERE ${ownedJobCondition(job)}

    RETURNING id
  `);

  if (result.rows.length === 0) {
    return "lost";
  }
  return nextStatus;
}

export async function recoverExpiredJobs() {
  const result = await db.execute(sql`
    WITH expired_jobs AS MATERIALIZED (
      SELECT
        id,
        attempt_count,
        max_attempts
      FROM files
      WHERE status = 'processing'
        AND deleted_at IS NULL
        AND (
          lease_expires_at IS NULL
          OR lease_expires_at <= NOW()
        )
      ORDER BY id
      LIMIT 20
      FOR UPDATE SKIP LOCKED
    )

    UPDATE files AS f
    SET
      status = CASE
        WHEN expired_jobs.attempt_count
          >= expired_jobs.max_attempts
        THEN 'failed'::file_status
        ELSE 'queued'::file_status
      END,
      progress = CASE
        WHEN f.chunks_prepared
        THEN f.progress
        ELSE 0
      END,
      processed_chunks = CASE
        WHEN f.chunks_prepared
        THEN f.processed_chunks
        ELSE 0
      END,
      chunk_count = CASE
        WHEN f.chunks_prepared
        THEN f.chunk_count
        ELSE 0
      END,
      worker_id = NULL,
      lease_token = NULL,
      heartbeat_at = NULL,
      lease_expires_at = NULL,
      next_retry_at = CASE
        WHEN expired_jobs.attempt_count
          >= expired_jobs.max_attempts
        THEN NULL
        ELSE NOW() + (
          LEAST(
            ${WORKER_CONFIG.MAX_RETRY_DELAY_MS},

            ${WORKER_CONFIG.BASE_RETRY_DELAY_MS}
              * POWER(
                2,
                GREATEST(
                  expired_jobs.attempt_count - 1,
                  0
                )
              )
          ) * INTERVAL '1 millisecond'
        )
      END,

      last_error =
        'Worker lease expired.',

      error_message = CASE
        WHEN expired_jobs.attempt_count
          >= expired_jobs.max_attempts

        THEN 'Worker recovery attempts exhausted.'

        ELSE 'Worker interrupted. Saved progress will be resumed.'
      END,

      processing_completed_at = CASE
        WHEN expired_jobs.attempt_count
          >= expired_jobs.max_attempts

        THEN NOW()

        ELSE NULL
      END,

      updated_at = NOW()

    FROM expired_jobs

    WHERE f.id = expired_jobs.id

    RETURNING f.id, f.status
  `);

  return result.rows;
}

export async function getOwnedWorkflowJob(
  fileId: number,
  workerId: string,
  leaseToken: string,
): Promise<PdfJob | null> {
  const [file] = await db
    .select()
    .from(files)
    .where(
      and(
        eq(files.id, fileId),
        eq(files.workerId, workerId),
        eq(files.leaseToken, leaseToken),
        eq(files.status, "processing"),
        isNull(files.deletedAt),
        isNull(files.dataPurgedAt),
        sql`${files.leaseExpiresAt} > NOW()`,
      ),
    )
    .limit(1);

  if (!file) {
    return null;
  }

  return { ...file, workerId, leaseToken };
}
