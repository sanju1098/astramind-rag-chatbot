import { randomUUID } from "node:crypto";

import { and, eq, isNull, sql } from "drizzle-orm";

import { db } from "./db-config";

import { files, type SelectFile } from "./db-schema";

import { getRetryDelay, WORKER_CONFIG } from "./worker-config";

// Types

export type PdfJob = SelectFile & {
  workerId: string;
  leaseToken: string;
};

export type EmbeddedChunk = {
  content: string;
  embedding: number[];
};

type ProgressUpdate = {
  progress: number;
  processedChunks?: number;
  chunkCount?: number;
};

// Errors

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

// Database-level ownership check

function ownedJobCondition(job: PdfJob) {
  return sql`
    id = ${job.id}
    AND worker_id = ${job.workerId}
    AND lease_token = ${job.leaseToken}
    AND status = 'processing'
    AND deleted_at IS NULL
    AND lease_expires_at > NOW()
  `;
}

// Claim next available job

export async function claimNextJob(workerId: string): Promise<PdfJob | null> {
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
          ${WORKER_CONFIG.LEASE_DURATION_MS}
          * INTERVAL '1 millisecond'
        )
      `,

      attemptCount: sql`
        ${files.attemptCount} + 1
      `,

      nextRetryAt: null,

      progress: 0,
      processedChunks: 0,
      chunkCount: 0,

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

// Renew job lease

export async function renewJobLease(job: PdfJob): Promise<boolean> {
  const [updated] = await db
    .update(files)
    .set({
      heartbeatAt: sql`NOW()`,

      leaseExpiresAt: sql`
        NOW() +
        (
          ${WORKER_CONFIG.LEASE_DURATION_MS}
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

// Verify that this worker still owns the job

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

// Update progress only if the worker owns the job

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

// Remove partial documents from an earlier attempt.
//
// Lock the parent file row while deleting documents.
// This prevents a stale worker from deleting documents
// belonging to a newer processing attempt.

export async function clearPartialDocuments(job: PdfJob): Promise<void> {
  const result = await db.execute(sql`
    WITH owned_job AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE ${ownedJobCondition(job)}
      FOR UPDATE
    ),
    removed_documents AS (
      DELETE FROM documents
      WHERE file_id IN (
        SELECT id FROM owned_job
      )
      RETURNING id
    )
    SELECT id
    FROM owned_job
  `);

  if (result.rows.length === 0) {
    throw new JobLeaseLostError(job.id);
  }
}

// Store embeddings and update progress atomically.
//
// The parent file is locked before inserting documents.
// If the worker has lost its lease, no rows are inserted.

export async function saveEmbeddedBatch(
  job: PdfJob,
  batch: EmbeddedChunk[],
  processedChunks: number,
  totalChunks: number,
): Promise<void> {
  if (batch.length === 0) {
    return;
  }

  const values = sql.join(
    batch.map((item) => {
      const vector = `[${item.embedding.join(",")}]`;

      return sql`
        (
          ${item.content}::text,
          ${vector}::vector
        )
      `;
    }),

    sql`, `,
  );

  const progress = Math.round(25 + (processedChunks / totalChunks) * 70);

  const result = await db.execute(sql`
    WITH owned_job AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE ${ownedJobCondition(job)}
      FOR UPDATE
    ),

    batch_data(content, embedding) AS (
      VALUES ${values}
    ),

    inserted_documents AS (
      INSERT INTO documents (
        content,
        embedding,
        file_id
      )
      SELECT
        batch_data.content,
        batch_data.embedding,
        owned_job.id
      FROM batch_data
      CROSS JOIN owned_job
      RETURNING id
    )

    UPDATE files
    SET
      progress = ${progress},
      processed_chunks = ${processedChunks},
      chunk_count = ${totalChunks},
      updated_at = NOW()
    WHERE id IN (
      SELECT id FROM owned_job
    )
    RETURNING id
  `);

  if (result.rows.length === 0) {
    throw new JobLeaseLostError(job.id);
  }
}

// Complete the job and remove temporary PDF parts.
//
// Both operations occur in one atomic SQL statement.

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

// Handle processing failure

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
    ? "Processing interrupted. Automatic retry scheduled."
    : permanentFailure
      ? errorMessage
      : "PDF processing failed after the maximum attempts.";

  const nextRetryAt = shouldRetry
    ? sql`
        NOW() +
        (
          ${retryDelay}
          * INTERVAL '1 millisecond'
        )
      `
    : sql`NULL`;

  const completedAt = shouldRetry ? sql`NULL` : sql`NOW()`;

  const result = await db.execute(sql`
    WITH updated_job AS (
      UPDATE files
      SET
        status = ${nextStatus}::file_status,

        progress = 0,
        processed_chunks = 0,
        chunk_count = 0,

        worker_id = NULL,
        lease_token = NULL,
        heartbeat_at = NULL,
        lease_expires_at = NULL,

        next_retry_at = ${nextRetryAt},

        last_error = ${errorMessage.slice(0, 2000)},
        error_message = ${publicMessage},

        processing_completed_at = ${completedAt},

        updated_at = NOW()

      WHERE ${ownedJobCondition(job)}

      RETURNING id
    ),

    removed_documents AS (
      DELETE FROM documents
      WHERE file_id IN (
        SELECT id FROM updated_job
      )
      RETURNING id
    )

    SELECT id
    FROM updated_job
  `);

  if (result.rows.length === 0) {
    return "lost";
  }

  return nextStatus;
}

// Recover jobs whose workers stopped sending heartbeats.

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
    ),

    recovered_jobs AS (
      UPDATE files AS f

      SET
        status = CASE
          WHEN expired_jobs.attempt_count
            >= expired_jobs.max_attempts
          THEN 'failed'::file_status
          ELSE 'queued'::file_status
        END,

        progress = 0,
        processed_chunks = 0,
        chunk_count = 0,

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

        last_error = 'Worker lease expired.',

        error_message = CASE
          WHEN expired_jobs.attempt_count
            >= expired_jobs.max_attempts
          THEN 'Worker recovery attempts exhausted.'
          ELSE 'Worker interrupted. Automatic retry scheduled.'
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
    ),

    removed_documents AS (
      DELETE FROM documents
      WHERE file_id IN (
        SELECT id FROM recovered_jobs
      )
      RETURNING id
    )

    SELECT id, status
    FROM recovered_jobs
  `);

  return result.rows;
}
