import { db } from "@/lib/db-config";
import { files } from "@/lib/db-schema";
import { processPdf } from "@/lib/pdf-processor";
import { and, eq, isNull, sql } from "drizzle-orm";

const POLL_INTERVAL_MS = 5_000;
const JOB_COOLDOWN_MS = 61_000;

let isRunning = true;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// Atomically claim the next queued file.
async function claimNextFile() {
  const [file] = await db
    .update(files)
    .set({
      status: "processing",
      progress: 0,
      processedChunks: 0,
      errorMessage: null,
      processingStartedAt: new Date(),
      processingCompletedAt: null,
      updatedAt: new Date(),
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
            ORDER BY created_at ASC, id ASC
            FOR UPDATE SKIP LOCKED
            LIMIT 1
          )`,
        ),
        eq(files.status, "queued"),
        isNull(files.deletedAt),
      ),
    )
    .returning();

  return file ?? null;
}

async function startWorker() {
  console.log("==============================");
  console.log("PDF Background Worker Started");
  console.log("==============================");

  while (isRunning) {
    try {
      const file = await claimNextFile();

      if (!file) {
        await sleep(POLL_INTERVAL_MS);
        continue;
      }

      console.log(`[Worker] Claimed file ${file.id}: ${file.name}`);

      await processPdf(file);

      // Avoid immediately starting another embedding
      // workload against the same Gemini API key.
      if (isRunning) {
        await sleep(JOB_COOLDOWN_MS);
      }
    } catch (error) {
      console.error("[Worker] Error:", error);

      if (isRunning) {
        await sleep(POLL_INTERVAL_MS);
      }
    }
  }

  console.log("[Worker] Stopped successfully");
}

function shutdown() {
  console.log("[Worker] Shutdown requested. Finishing current job...");

  isRunning = false;
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startWorker().catch((error) => {
  console.error("[Worker] Fatal error:", error);
  process.exitCode = 1;
});
