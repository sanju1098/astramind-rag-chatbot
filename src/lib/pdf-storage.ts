import { mkdtemp, open, rm } from "node:fs/promises";

import { tmpdir } from "node:os";
import { join } from "node:path";

import { and, eq } from "drizzle-orm";

import { db } from "./db-config";

import { fileUploadParts } from "./db-schema";

import {
  assertJobOwnership,
  PermanentJobError,
  updateJobProgress,
  type PdfJob,
} from "./pdf-jobs";

import { getTotalParts, UPLOAD_PART_SIZE } from "./upload-config";

import { WORKER_CONFIG } from "./worker-config";

export type TemporaryPdf = {
  directory: string;
  filePath: string;
  cleanup: () => Promise<void>;
};

export async function reconstructPdfToDisk(
  job: PdfJob,
  signal: AbortSignal,
): Promise<TemporaryPdf> {
  const directory = await mkdtemp(
    join(
      tmpdir(),
      `${WORKER_CONFIG.TEMP_DIRECTORY_PREFIX}${job.id}-${job.leaseToken}-`,
    ),
  );

  const filePath = join(directory, "document.pdf");

  const cleanup = async () => {
    await rm(directory, {
      recursive: true,
      force: true,
    });
  };

  try {
    const handle = await open(filePath, "wx");

    let offset = 0;

    const totalParts = getTotalParts(job.size);

    try {
      for (let partNumber = 0; partNumber < totalParts; partNumber++) {
        signal.throwIfAborted();

        await assertJobOwnership(job);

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
          throw new PermanentJobError(`Missing upload part ${partNumber}.`);
        }

        const expectedSize = Math.min(UPLOAD_PART_SIZE, job.size - offset);

        if (part.size !== expectedSize || part.data.length !== expectedSize) {
          throw new PermanentJobError("PDF upload data is corrupted.");
        }

        let written = 0;

        while (written < part.data.length) {
          const result = await handle.write(
            part.data,
            written,
            part.data.length - written,
            offset + written,
          );

          if (result.bytesWritten === 0) {
            throw new Error("Unable to write PDF data.");
          }

          written += result.bytesWritten;
        }

        offset += written;

        await updateJobProgress(job, {
          progress: Math.round(((partNumber + 1) / totalParts) * 10),
        });
      }

      if (offset !== job.size) {
        throw new PermanentJobError("Reconstructed PDF size mismatch.");
      }
    } finally {
      await handle.close();
    }

    console.log(`[Storage] PDF ${job.id} reconstructed on disk`);

    return {
      directory,
      filePath,
      cleanup,
    };
  } catch (error) {
    await cleanup().catch((cleanupError) => {
      console.error("[Storage] Cleanup failed:", cleanupError);
    });

    throw error;
  }
}
