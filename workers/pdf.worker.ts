import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import {
  claimNextJob,
  failJob,
  JobLeaseLostError,
  recoverExpiredJobs,
  renewJobLease,
  type PdfJob,
} from "../src/lib/pdf-jobs";
import { processPdf } from "../src/lib/pdf-processor";
import { sleep, WORKER_CONFIG } from "../src/lib/worker-config";
import { createLogger, getErrorMetadata } from "../src/lib/logger";

// Unique worker identifier
const WORKER_ID = `${hostname()}-${process.pid}-${randomUUID()}`;
const logger = createLogger("pdf-worker");

let isRunning = true;
let currentJob: PdfJob | null = null;
let lastRecoveryAt = 0;

// Heartbeat management
function startHeartbeat(job: PdfJob, controller: AbortController) {
  let heartbeatInProgress = false;
  let stopped = false;

  const heartbeat = async () => {
    if (stopped || heartbeatInProgress || controller.signal.aborted) {
      return;
    }
    heartbeatInProgress = true;
    try {
      const renewed = await renewJobLease(job);
      if (!renewed && !stopped) {
        console.warn(`[Heartbeat] Lease lost for file ${job.id}`);
        controller.abort(new JobLeaseLostError(job.id));
        return;
      }

      if (!stopped) {
        console.log(`[Heartbeat] Lease renewed for file ${job.id}`);
      }
    } catch (error) {
      console.error(`[Heartbeat] Renewal failed for file ${job.id}:`, error);

      // Stop processing conservatively when ownership cannot be confirmed.
      if (!stopped) {
        controller.abort(new JobLeaseLostError(job.id));
      }
    } finally {
      heartbeatInProgress = false;
    }
  };

  const intervalId = setInterval(() => {
    void heartbeat();
  }, WORKER_CONFIG.HEARTBEAT_INTERVAL_MS);

  return () => {
    stopped = true;
    clearInterval(intervalId);
  };
}

// Recover abandoned jobs
async function runRecovery(force = false): Promise<void> {
  const now = Date.now();
  if (!force && now - lastRecoveryAt < WORKER_CONFIG.RECOVERY_INTERVAL_MS) {
    return;
  }

  const recoveredJobs = await recoverExpiredJobs();
  lastRecoveryAt = Date.now();
  for (const job of recoveredJobs) {
    console.log(`[Recovery] File ${job.id} recovered. Status: ${job.status}`);
  }
}

// Process a claimed job
async function executeJob(job: PdfJob): Promise<void> {
  currentJob = job;

  const startedAt = Date.now();
  logger.info("PDF processing started", {
    fileId: job.id,
    attempt: job.attemptCount,
    maxAttempts: job.maxAttempts,
  });

  const controller = new AbortController();
  const stopHeartbeat = startHeartbeat(job, controller);
  try {
    console.log(`[Worker] Claimed file ${job.id}: ${job.name}`);
    console.log(`[Worker] Attempt ${job.attemptCount}/${job.maxAttempts}`);
    await processPdf(job, controller.signal);
    console.log(`[Worker] File ${job.id} completed`);
    logger.info("PDF processing completed", {
      fileId: job.id,
      durationMs: Date.now() - startedAt,
    });
  } catch (error) {
    if (error instanceof JobLeaseLostError || controller.signal.aborted) {
      console.warn(
        `[Worker] Stopped file ${job.id} because job ownership was lost`,
      );
      logger.warn("PDF processing interrupted", {
        fileId: job.id,
        attempt: job.attemptCount,
        durationMs: Date.now() - startedAt,
        ...getErrorMetadata(error),
      });

      // Do not modify the job.
      // Recovery will handle it after lease expiry.
      return;
    }

    console.error(`[Worker] File ${job.id} failed:`, error);
    try {
      const status = await failJob(job, error);

      if (status === "queued") {
        console.log(`[Worker] File ${job.id} scheduled for automatic retry`);
      } else if (status === "failed") {
        console.error(`[Worker] File ${job.id} marked as failed`);
      } else {
        console.warn(
          `[Worker] File ${job.id} is no longer owned by this worker`,
        );
      }
    } catch (failureError) {
      console.error(
        `[Worker] Unable to record failure for file ${job.id}:`,
        failureError,
      );

      // The job remains recoverable after its lease expires.
    }
  } finally {
    stopHeartbeat();
    currentJob = null;
  }
}

// Interruptible idle wait
async function idleWait(ms: number) {
  const endTime = Date.now() + ms;
  while (isRunning && Date.now() < endTime) {
    await sleep(Math.min(1000, endTime - Date.now()));
  }
}

// Main worker loop
async function startWorker() {
  console.log("====================================");
  console.log("PDF Background Worker Started");
  console.log(`Worker ID: ${WORKER_ID}`);
  console.log(`Heartbeat: ${WORKER_CONFIG.HEARTBEAT_INTERVAL_MS / 1000}s`);
  console.log(`Lease duration: ${WORKER_CONFIG.LEASE_DURATION_MS / 1000}s`);
  console.log("====================================");
  while (isRunning) {
    try {
      // Recover expired jobs before claiming the next available document.
      await runRecovery();
      if (!isRunning) {
        break;
      }

      const job = await claimNextJob(WORKER_ID);
      if (!job) {
        await idleWait(WORKER_CONFIG.POLL_INTERVAL_MS);
        continue;
      }

      await executeJob(job);
      if (isRunning) {
        await idleWait(WORKER_CONFIG.JOB_COOLDOWN_MS);
      }
    } catch (error) {
      console.error("[Worker] Unexpected error:", error);
      await idleWait(WORKER_CONFIG.POLL_INTERVAL_MS);
    }
  }
  console.log("[Worker] Stopped successfully");
}

// Graceful shutdown
function shutdown(signal: string) {
  if (!isRunning) {
    return;
  }
  console.log(`[Worker] Received ${signal}`);
  isRunning = false;

  if (currentJob) {
    console.log(
      `[Worker] Finishing current job ${currentJob.id} before shutdown`,
    );
  } else {
    console.log("[Worker] Shutting down...");
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

// Start worker
startWorker().catch((error) => {
  logger.error("Fatal PDF worker error", {
    ...getErrorMetadata(error),
  });
  process.exitCode = 1;
});
