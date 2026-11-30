import { and, eq } from "drizzle-orm";

import { chunkContent } from "./chunking";
import { db } from "./db-config";
import { fileUploadParts } from "./db-schema";

import { generateEmbeddings } from "./embeddings";

import {
  assertJobOwnership,
  clearPartialDocuments,
  completeJob,
  PermanentJobError,
  saveEmbeddedBatch,
  updateJobProgress,
  type PdfJob,
} from "./pdf-jobs";

import { extractTextFromBuffer } from "./pdf-utils";

import { getTotalParts, UPLOAD_PART_SIZE } from "./upload-config";

import { sleep, WORKER_CONFIG } from "./worker-config";

// Sanitize extracted PDF text

function sanitizeText(text: string): string {
  return text
    .replace(
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
      "",
    )
    .replace(/\uFFFD/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

// Check cancellation and job ownership

async function ensureActive(job: PdfJob, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();

  await assertJobOwnership(job);

  signal.throwIfAborted();
}

// Wait while supporting cancellation

async function interruptibleSleep(
  ms: number,
  signal: AbortSignal,
): Promise<void> {
  const endTime = Date.now() + ms;

  while (Date.now() < endTime) {
    signal.throwIfAborted();

    await sleep(Math.min(1000, endTime - Date.now()));
  }

  signal.throwIfAborted();
}

// Reconstruct the uploaded PDF

async function reconstructPdf(
  job: PdfJob,
  signal: AbortSignal,
): Promise<Buffer> {
  const totalParts = getTotalParts(job.size);

  const buffer = Buffer.alloc(job.size);

  let offset = 0;

  for (let partNumber = 0; partNumber < totalParts; partNumber++) {
    await ensureActive(job, signal);

    const [part] = await db
      .select({
        data: fileUploadParts.data,
        size: fileUploadParts.size,
      })
      .from(fileUploadParts)
      .where(
        and(
          eq(fileUploadParts.fileId, job.id),

          eq(fileUploadParts.partNumber, partNumber),
        ),
      )
      .limit(1);

    if (!part) {
      throw new PermanentJobError(
        `Missing PDF upload part ${partNumber}. Please upload the file again.`,
      );
    }

    const expectedSize = Math.min(UPLOAD_PART_SIZE, job.size - offset);

    if (part.size !== expectedSize || part.data.length !== expectedSize) {
      throw new PermanentJobError(
        "PDF upload data is incomplete or corrupted. Please upload the file again.",
      );
    }

    part.data.copy(buffer, offset);

    offset += part.data.length;

    const progress = Math.round(((partNumber + 1) / totalParts) * 10);

    await updateJobProgress(job, {
      progress,
    });
  }

  if (offset !== job.size) {
    throw new PermanentJobError(
      "Reconstructed PDF size does not match the original file.",
    );
  }

  return buffer;
}

// Main PDF processing function

export async function processPdf(
  job: PdfJob,
  signal: AbortSignal,
): Promise<void> {
  const fileId = job.id;

  console.log(`[PDF ${fileId}] Processing ${job.name}`);

  console.log(`[PDF ${fileId}] Attempt ${job.attemptCount}/${job.maxAttempts}`);

  await ensureActive(job, signal);

  // Remove partial chunks from previous attempts.

  await clearPartialDocuments(job);

  await updateJobProgress(job, {
    progress: 0,
    processedChunks: 0,
    chunkCount: 0,
  });

  // Step 1: Reconstruct PDF

  let pdfBuffer: Buffer | null = await reconstructPdf(job, signal);

  await ensureActive(job, signal);

  console.log(`[PDF ${fileId}] PDF reconstructed`);

  await updateJobProgress(job, {
    progress: 10,
  });

  // Step 2: Extract text

  const extractedText = await extractTextFromBuffer(pdfBuffer);

  pdfBuffer = null;

  await ensureActive(job, signal);

  const sanitizedText = sanitizeText(extractedText);

  if (!sanitizedText) {
    throw new PermanentJobError(
      "No readable text found. Scanned PDFs may require OCR.",
    );
  }

  await updateJobProgress(job, {
    progress: 20,
  });

  console.log(`[PDF ${fileId}] Text extracted`);

  // Step 3: Generate text chunks

  const chunks = await chunkContent(sanitizedText);

  await ensureActive(job, signal);

  if (chunks.length === 0) {
    throw new PermanentJobError("No valid text chunks were generated.");
  }

  const totalChunks = chunks.length;

  await updateJobProgress(job, {
    progress: 25,
    processedChunks: 0,
    chunkCount: totalChunks,
  });

  console.log(`[PDF ${fileId}] Generated ${totalChunks} chunks`);

  // Step 4: Generate and store embeddings

  const batchSize = WORKER_CONFIG.EMBEDDING_BATCH_SIZE;

  for (let index = 0; index < totalChunks; index += batchSize) {
    await ensureActive(job, signal);

    // Respect the existing Gemini rate limit.

    if (index > 0) {
      await interruptibleSleep(WORKER_CONFIG.EMBEDDING_DELAY_MS, signal);
    }

    await ensureActive(job, signal);

    const batch = chunks.slice(index, index + batchSize);

    const embeddings = await generateEmbeddings(batch);

    await ensureActive(job, signal);

    if (
      embeddings.length !== batch.length ||
      embeddings.some(
        (embedding) =>
          embedding.length !== 1536 ||
          embedding.some((value) => !Number.isFinite(value)),
      )
    ) {
      throw new Error("Invalid embeddings returned by the provider.");
    }

    const processedChunks = Math.min(index + batch.length, totalChunks);

    // Embeddings and progress are saved atomically.

    await saveEmbeddedBatch(
      job,

      batch.map((content, batchIndex) => ({
        content,
        embedding: Array.from(embeddings[batchIndex]),
      })),

      processedChunks,

      totalChunks,
    );

    console.log(
      `[PDF ${fileId}] ${processedChunks}/${totalChunks} chunks processed`,
    );
  }

  // Step 5: Complete the job

  await ensureActive(job, signal);

  await completeJob(job, totalChunks);

  console.log(`[PDF ${fileId}] Processing completed successfully`);

  console.log(`[PDF ${fileId}] Temporary binary parts removed`);
}
