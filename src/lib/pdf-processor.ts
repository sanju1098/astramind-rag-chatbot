import { chunkContent } from "./chunking";
import { generateEmbeddings } from "./embeddings";
import {
  assertJobOwnership,
  completeJob,
  PermanentJobError,
  updateJobProgress,
  type PdfJob,
} from "./pdf-jobs";
import {
  getCheckpoint,
  getEmbeddingCounts,
  getPendingChunks,
  markChunksPrepared,
  resetIncompleteChunks,
  saveEmbeddingCheckpoint,
  saveTextChunks,
} from "./pdf-checkpoints";
import { reconstructPdfToDisk } from "./pdf-storage";
import { extractPdfInWorker } from "./pdf-parser-client";
import { sleep, WORKER_CONFIG } from "./worker-config";

async function ensureActive(job: PdfJob, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  await assertJobOwnership(job);
  signal.throwIfAborted();
}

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

export async function prepareChunks(
  job: PdfJob,
  signal: AbortSignal,
): Promise<number> {
  await ensureActive(job, signal);
  await resetIncompleteChunks(job);
  console.log(`[PDF ${job.id}] Preparing text chunks`);
  const temporaryPdf = await reconstructPdfToDisk(job, signal);

  try {
    await ensureActive(job, signal);
    await updateJobProgress(job, {
      progress: 10,
    });

    console.log(`[PDF ${job.id}] Starting parser thread`);
    const extracted = await extractPdfInWorker(temporaryPdf.filePath, signal);
    await ensureActive(job, signal);
    console.log(`[PDF ${job.id}] Extracted ${extracted.pageCount} pages`);

    if (!extracted.text.trim()) {
      throw new PermanentJobError(
        "No readable text found. Scanned PDFs may require OCR.",
      );
    }

    await updateJobProgress(job, { progress: 20 });

    const chunks = await chunkContent(extracted.text);

    extracted.text = "";
    await ensureActive(job, signal);

    if (chunks.length === 0) {
      throw new PermanentJobError("No valid text chunks generated.");
    }

    const totalChunks = chunks.length;
    console.log(`[PDF ${job.id}] Generated ${totalChunks} text chunks`);

    const batchSize = WORKER_CONFIG.CHUNK_INSERT_BATCH_SIZE;
    for (let index = 0; index < totalChunks; index += batchSize) {
      await ensureActive(job, signal);
      const batch = chunks.slice(index, index + batchSize);
      await saveTextChunks(job, batch, index);
      const savedChunks = Math.min(index + batch.length, totalChunks);
      const progress = Math.min(
        24,
        20 + Math.round((savedChunks / totalChunks) * 4),
      );

      await updateJobProgress(job, {
        progress,
        chunkCount: totalChunks,
      });

      console.log(
        `[PDF ${job.id}] Saved ${savedChunks}/${totalChunks} text chunks`,
      );
    }

    await markChunksPrepared(job, totalChunks);
    console.log(`[PDF ${job.id}] Text checkpoint completed`);

    return totalChunks;
  } finally {
    await temporaryPdf.cleanup().catch((error) => {
      console.error(`[PDF ${job.id}] Temporary cleanup failed:`, error);
    });
  }
}

export async function processEmbeddingBatch(
  job: PdfJob,
  signal: AbortSignal,
): Promise<boolean> {
  await ensureActive(job, signal);
  const pendingChunks = await getPendingChunks(
    job,
    WORKER_CONFIG.EMBEDDING_BATCH_SIZE,
  );

  if (pendingChunks.length === 0) {
    return false;
  }

  const embeddings = await generateEmbeddings(
    pendingChunks.map((chunk) => chunk.content),
  );

  await ensureActive(job, signal);

  if (
    embeddings.length !== pendingChunks.length ||
    embeddings.some(
      (embedding) =>
        embedding.length !== 1536 ||
        embedding.some((value) => !Number.isFinite(value)),
    )
  ) {
    throw new Error("Invalid embeddings returned by Gemini.");
  }

  await saveEmbeddingCheckpoint(
    job,
    pendingChunks.map((chunk, index) => ({
      id: chunk.id,
      embedding: Array.from(embeddings[index]),
    })),
  );

  const counts = await getEmbeddingCounts(job);

  console.log(
    `[PDF ${job.id}] ${counts.completed}/${counts.total} embeddings saved`,
  );

  return counts.completed < counts.total;
}

export async function processPdf(
  job: PdfJob,
  signal: AbortSignal,
): Promise<void> {
  console.log(`[PDF ${job.id}] Processing ${job.name}`);
  console.log(`[PDF ${job.id}] Attempt ${job.attemptCount}/${job.maxAttempts}`);
  await ensureActive(job, signal);
  const checkpoint = await getCheckpoint(job);
  let totalChunks: number;

  if (checkpoint.chunksPrepared) {
    totalChunks = checkpoint.chunkCount;
    const counts = await getEmbeddingCounts(job);

    if (totalChunks <= 0 || counts.total !== totalChunks) {
      throw new PermanentJobError(
        "Saved text checkpoint is inconsistent. Please upload the PDF again.",
      );
    }

    console.log(`[PDF ${job.id}] Resuming saved checkpoint`);
    console.log(
      `[PDF ${job.id}] ${counts.completed}/${totalChunks} embeddings already saved`,
    );

    await updateJobProgress(job, {
      processedChunks: counts.completed,
      chunkCount: totalChunks,
      progress: Math.round(25 + (counts.completed / totalChunks) * 70),
    });
  } else {
    totalChunks = await prepareChunks(job, signal);
  }

  await processEmbeddingBatch(job, signal);
  await ensureActive(job, signal);

  const finalCounts = await getEmbeddingCounts(job);
  if (
    finalCounts.total !== totalChunks ||
    finalCounts.completed !== totalChunks
  ) {
    throw new Error("Embedding processing is incomplete.");
  }

  await updateJobProgress(job, {
    progress: 95,
    processedChunks: finalCounts.completed,
    chunkCount: totalChunks,
  });

  await completeJob(job, totalChunks);
  console.log(`[PDF ${job.id}] Processing completed successfully`);
}

export async function finalizePdf(
  job: PdfJob,
  signal: AbortSignal,
): Promise<void> {
  await ensureActive(job, signal);

  const checkpoint = await getCheckpoint(job);
  const counts = await getEmbeddingCounts(job);

  if (
    !checkpoint.chunksPrepared ||
    checkpoint.chunkCount <= 0 ||
    counts.total !== checkpoint.chunkCount ||
    counts.completed !== counts.total
  ) {
    throw new Error("Embedding processing is incomplete.");
  }

  await updateJobProgress(job, {
    progress: 95,
    processedChunks: counts.completed,
    chunkCount: counts.total,
  });

  await completeJob(job, counts.total);
}
