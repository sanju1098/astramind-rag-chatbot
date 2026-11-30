import { and, eq, isNull } from "drizzle-orm";

import { chunkContent } from "./chunking";
import { db } from "./db-config";
import {
  documents,
  files,
  fileUploadParts,
  type SelectFile,
} from "./db-schema";
import { generateEmbeddings } from "./embeddings";
import { extractTextFromBuffer } from "./pdf-utils";
import { getTotalParts, UPLOAD_PART_SIZE } from "./upload-config";

const EMBEDDING_BATCH_SIZE = 90;
const EMBEDDING_DELAY_MS = 61_000;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function sanitizeText(text: string): string {
  return text
    .toWellFormed()
    .replace(/\uFFFD/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

// Ensure the file has not been deleted or cancelled.
async function ensureFileIsActive(fileId: number) {
  const [file] = await db
    .select({ id: files.id })
    .from(files)
    .where(
      and(
        eq(files.id, fileId),
        eq(files.status, "processing"),
        isNull(files.deletedAt),
      ),
    )
    .limit(1);

  if (!file) {
    throw new Error("File is no longer active.");
  }
}

// Update processing progress.
async function updateProgress(
  fileId: number,
  progress: number,
  processedChunks?: number,
  chunkCount?: number,
) {
  const [updated] = await db
    .update(files)
    .set({
      progress,
      updatedAt: new Date(),

      ...(processedChunks !== undefined ? { processedChunks } : {}),

      ...(chunkCount !== undefined ? { chunkCount } : {}),
    })
    .where(
      and(
        eq(files.id, fileId),
        eq(files.status, "processing"),
        isNull(files.deletedAt),
      ),
    )
    .returning({ id: files.id });

  if (!updated) {
    throw new Error("File processing was cancelled.");
  }
}

// Reconstruct the original PDF.
async function reconstructPdf(file: SelectFile) {
  const totalParts = getTotalParts(file.size);

  const buffer = Buffer.alloc(file.size);

  let offset = 0;

  for (let partNumber = 0; partNumber < totalParts; partNumber++) {
    await ensureFileIsActive(file.id);

    const [part] = await db
      .select({
        data: fileUploadParts.data,
        size: fileUploadParts.size,
      })
      .from(fileUploadParts)
      .where(
        and(
          eq(fileUploadParts.fileId, file.id),
          eq(fileUploadParts.partNumber, partNumber),
        ),
      )
      .limit(1);

    if (!part) {
      throw new Error(`Missing PDF upload part: ${partNumber}`);
    }

    const expectedSize = Math.min(UPLOAD_PART_SIZE, file.size - offset);

    if (part.data.length !== expectedSize || part.size !== expectedSize) {
      throw new Error(`Invalid PDF upload part: ${partNumber}`);
    }

    part.data.copy(buffer, offset);

    offset += part.data.length;

    const progress = Math.round(((partNumber + 1) / totalParts) * 10);

    await updateProgress(file.id, progress);
  }

  if (offset !== file.size) {
    throw new Error("Reconstructed PDF size mismatch.");
  }

  return buffer;
}

// Remove temporary binary upload parts.
export async function cleanupUploadParts(fileId: number) {
  await db.delete(fileUploadParts).where(eq(fileUploadParts.fileId, fileId));
}

// Main PDF processing function.
export async function processPdf(file: SelectFile) {
  const fileId = file.id;

  console.log(`[PDF ${fileId}] Processing ${file.name}`);

  try {
    await ensureFileIsActive(fileId);

    // Remove partially stored chunks from an earlier attempt.
    await db.delete(documents).where(eq(documents.fileId, fileId));

    await updateProgress(fileId, 0, 0, 0);

    // Step 1: Reconstruct PDF.
    let pdfBuffer: Buffer | null = await reconstructPdf(file);

    await updateProgress(fileId, 10);

    console.log(`[PDF ${fileId}] PDF reconstructed`);

    // Step 2: Extract text.
    const extractedText = await extractTextFromBuffer(pdfBuffer);

    // Release our reference to the original buffer.
    pdfBuffer = null;

    const sanitizedText = sanitizeText(extractedText);

    if (!sanitizedText) {
      throw new Error("No readable text found in the PDF.");
    }

    await updateProgress(fileId, 20);

    console.log(`[PDF ${fileId}] Text extracted`);

    // Step 3: Generate text chunks.
    const chunks = await chunkContent(sanitizedText);

    if (!chunks.length) {
      throw new Error("No valid text chunks generated.");
    }

    const totalChunks = chunks.length;

    await updateProgress(fileId, 25, 0, totalChunks);

    console.log(`[PDF ${fileId}] Generated ${totalChunks} chunks`);

    // Step 4: Generate and store embeddings.
    for (let i = 0; i < totalChunks; i += EMBEDDING_BATCH_SIZE) {
      await ensureFileIsActive(fileId);

      // Preserve the configured Gemini rate-limit delay.
      if (i > 0) {
        await sleep(EMBEDDING_DELAY_MS);
      }

      await ensureFileIsActive(fileId);

      const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);

      const embeddings = await generateEmbeddings(batch);

      if (
        embeddings.length !== batch.length ||
        embeddings.some(
          (embedding) =>
            embedding.length !== 1536 ||
            embedding.some((value) => !Number.isFinite(value)),
        )
      ) {
        throw new Error("Invalid embeddings returned.");
      }

      await ensureFileIsActive(fileId);

      await db.insert(documents).values(
        batch.map((content, index) => ({
          content,
          embedding: embeddings[index],
          fileId,
        })),
      );

      const processedChunks = Math.min(i + batch.length, totalChunks);

      const progress = Math.round(25 + (processedChunks / totalChunks) * 70);

      await updateProgress(fileId, progress, processedChunks, totalChunks);

      console.log(
        `[PDF ${fileId}] ${processedChunks}/${totalChunks} chunks processed`,
      );
    }

    // Step 5: Mark file as successfully processed.
    const [completed] = await db
      .update(files)
      .set({
        status: "completed",
        progress: 100,
        processedChunks: totalChunks,
        chunkCount: totalChunks,
        errorMessage: null,
        processingCompletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(files.id, fileId),
          eq(files.status, "processing"),
          isNull(files.deletedAt),
        ),
      )
      .returning({ id: files.id });

    if (!completed) {
      throw new Error("File processing was cancelled.");
    }

    console.log(`[PDF ${fileId}] Processing completed successfully`);
  } catch (error) {
    console.error(`[PDF ${fileId}] Processing failed:`, error);

    // Failed chunks must not remain searchable.
    await db.delete(documents).where(eq(documents.fileId, fileId));

    await db
      .update(files)
      .set({
        status: "failed",
        processedChunks: 0,
        progress: 0,
        errorMessage: "PDF processing failed. Please retry or upload again.",
        processingCompletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(files.id, fileId),
          eq(files.status, "processing"),
          isNull(files.deletedAt),
        ),
      );

    // Preserve binary parts for a future retry.
    return;
  }

  // Step 6: Clean up binary parts.
  // A cleanup failure must not invalidate a completed PDF.
  try {
    await cleanupUploadParts(fileId);

    console.log(`[PDF ${fileId}] Temporary binary parts removed`);
  } catch (error) {
    console.error(`[PDF ${fileId}] Cleanup failed:`, error);
  }
}
