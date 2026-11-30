import { sql } from "drizzle-orm";

import { db } from "./db-config";

import {
  assertJobOwnership,
  JobLeaseLostError,
  ownedJobCondition,
  type PdfJob,
} from "./pdf-jobs";

export type PendingChunk = {
  id: number;
  chunkIndex: number;
  content: string;
};

export type ChunkEmbedding = {
  id: number;
  embedding: number[];
};

// Get the current processing checkpoint

export async function getCheckpoint(job: PdfJob) {
  const result = await db.execute(sql`
    SELECT
      chunks_prepared,
      chunk_count,
      processed_chunks
    FROM files
    WHERE ${ownedJobCondition(job)}
  `);

  const row = result.rows[0];

  if (!row) {
    throw new JobLeaseLostError(job.id);
  }

  return {
    chunksPrepared: row.chunks_prepared === true,

    chunkCount: Number(row.chunk_count),

    processedChunks: Number(row.processed_chunks),
  };
}

// Remove incomplete chunk preparation.
//
// This only runs when the chunk preparation
// checkpoint has not been completed.

export async function resetIncompleteChunks(job: PdfJob): Promise<void> {
  const result = await db.execute(sql`
    WITH owned_job AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE ${ownedJobCondition(job)}
        AND chunks_prepared = FALSE
      FOR UPDATE
    ),

    removed_chunks AS (
      DELETE FROM documents
      WHERE file_id IN (
        SELECT id FROM owned_job
      )
      RETURNING id
    )

    UPDATE files
    SET
      chunk_count = 0,
      processed_chunks = 0,
      progress = 0,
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

// Save text chunks without embeddings

export async function saveTextChunks(
  job: PdfJob,
  chunks: string[],
  startIndex: number,
): Promise<void> {
  if (chunks.length === 0) {
    return;
  }

  const values = sql.join(
    chunks.map((content, index) => {
      return sql`
        (
          ${startIndex + index}::integer,
          ${content}::text
        )
      `;
    }),

    sql`, `,
  );

  const result = await db.execute(sql`
    WITH owned_job AS MATERIALIZED (
      SELECT id
      FROM files
      WHERE ${ownedJobCondition(job)}
        AND chunks_prepared = FALSE
      FOR UPDATE
    ),

    batch_data(chunk_index, content) AS (
      VALUES ${values}
    ),

    inserted_chunks AS (
      INSERT INTO documents (
        file_id,
        chunk_index,
        content,
        embedding
      )
      SELECT
        owned_job.id,
        batch_data.chunk_index,
        batch_data.content,
        NULL
      FROM batch_data
      CROSS JOIN owned_job

      ON CONFLICT (
        file_id,
        chunk_index
      )
      DO NOTHING

      RETURNING id
    )

    SELECT id
    FROM owned_job
  `);

  if (result.rows.length === 0) {
    throw new JobLeaseLostError(job.id);
  }
}

// Mark all text chunks as prepared

export async function markChunksPrepared(
  job: PdfJob,
  totalChunks: number,
): Promise<void> {
  const result = await db.execute(sql`
    UPDATE files

    SET
      chunks_prepared = TRUE,
      chunk_count = ${totalChunks},
      processed_chunks = 0,
      progress = 25,
      updated_at = NOW()

    WHERE ${ownedJobCondition(job)}
      AND chunks_prepared = FALSE
      AND (
        SELECT COUNT(*)
        FROM documents
        WHERE file_id = ${job.id}
          AND chunk_index IS NOT NULL
      ) = ${totalChunks}

    RETURNING id
  `);

  if (result.rows.length === 0) {
    throw new Error("Unable to finalize chunk preparation.");
  }
}

// Fetch only chunks without embeddings

export async function getPendingChunks(
  job: PdfJob,
  limit: number,
): Promise<PendingChunk[]> {
  await assertJobOwnership(job);

  const result = await db.execute(sql`
    SELECT
      id,
      chunk_index,
      content

    FROM documents

    WHERE file_id = ${job.id}
      AND embedding IS NULL
      AND chunk_index IS NOT NULL

    ORDER BY chunk_index ASC

    LIMIT ${limit}
  `);

  return result.rows.map((row) => ({
    id: Number(row.id),

    chunkIndex: Number(row.chunk_index),

    content: String(row.content),
  }));
}

// Save generated embeddings and update
// the progress checkpoint atomically.

export async function saveEmbeddingCheckpoint(
  job: PdfJob,
  batch: ChunkEmbedding[],
): Promise<void> {
  if (batch.length === 0) {
    return;
  }

  const values = sql.join(
    batch.map((item) => {
      const vector = `[${item.embedding.join(",")}]`;

      return sql`
        (
          ${item.id}::integer,
          ${vector}::vector
        )
      `;
    }),

    sql`, `,
  );

  const result = await db.execute(sql`
    WITH owned_job AS MATERIALIZED (
      SELECT
        id,
        chunk_count,
        processed_chunks
      FROM files

      WHERE ${ownedJobCondition(job)}
        AND chunks_prepared = TRUE

      FOR UPDATE
    ),

    batch_data(id, embedding) AS (
      VALUES ${values}
    ),

    updated_chunks AS (
      UPDATE documents AS d

      SET embedding =
        batch_data.embedding

      FROM batch_data, owned_job

      WHERE d.id = batch_data.id
        AND d.file_id = owned_job.id
        AND d.embedding IS NULL

      RETURNING d.id
    ),

    batch_count AS (
      SELECT COUNT(*)::integer AS count
      FROM updated_chunks
    )

    UPDATE files AS f

    SET
      processed_chunks = LEAST(
        f.chunk_count,
        f.processed_chunks +
          batch_count.count
      ),

      progress = LEAST(
        95,
        25 + ROUND(
          (
            (
              f.processed_chunks +
                batch_count.count
            )::numeric /
            GREATEST(f.chunk_count, 1)
          ) * 70
        )::integer
      ),

      updated_at = NOW()

    FROM owned_job, batch_count

    WHERE f.id = owned_job.id

    RETURNING f.id
  `);

  if (result.rows.length === 0) {
    throw new JobLeaseLostError(job.id);
  }
}

// Verify the actual database checkpoint

export async function getEmbeddingCounts(job: PdfJob) {
  await assertJobOwnership(job);

  const result = await db.execute(sql`
    SELECT
      COUNT(*)::integer AS total,

      COUNT(embedding)::integer
        AS completed

    FROM documents

    WHERE file_id = ${job.id}
      AND chunk_index IS NOT NULL
  `);

  const row = result.rows[0];

  return {
    total: Number(row?.total ?? 0),

    completed: Number(row?.completed ?? 0),
  };
}
