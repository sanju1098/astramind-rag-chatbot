import { runDatabaseMaintenance } from "../src/lib/db-maintenance";
import { cleanupTemporaryDirectories } from "../src/lib/temp-cleanup";
import { MAINTENANCE_CONFIG } from "../src/lib/maintenance-config";
import { sleep } from "../src/lib/worker-config";
import { createLogger, getErrorMetadata } from "../src/lib/logger";

const logger = createLogger("maintenance-worker");
let isRunning = true;
const runOnce = process.argv.includes("--once");

// Execute one complete maintenance cycle
async function executeMaintenanceCycle() {
  const startedAt = Date.now();
  console.log("====================================");
  console.log("[Maintenance] Starting cleanup cycle");
  console.log(`[Maintenance] Started at ${new Date().toISOString()}`);
  const databaseResult = await runDatabaseMaintenance();
  console.log("[Maintenance] Database cleanup result:", databaseResult);

  let tempCleanupFailed = false;
  try {
    const temporaryResult = await cleanupTemporaryDirectories();
    console.log(
      "[Maintenance] Temporary directory cleanup result:",
      temporaryResult,
    );
  } catch (error) {
    tempCleanupFailed = true;
    console.error("[Maintenance] Temporary cleanup failed:", error);
  }

  const duration = Date.now() - startedAt;
  console.log(`[Maintenance] Cycle finished in ${duration}ms`);
  console.log("====================================");
  return databaseResult.failedTasks === 0 && !tempCleanupFailed;
}

// Interruptible maintenance wait
async function idleWait(ms: number) {
  const endTime = Date.now() + ms;
  while (isRunning && Date.now() < endTime) {
    await sleep(Math.min(1000, endTime - Date.now()));
  }
}

// Main maintenance worker
async function startWorker() {
  console.log("Database Maintenance Worker Started");
  logger.info("Maintenance worker started", {
    intervalMs: MAINTENANCE_CONFIG.INTERVAL_MS,
    runOnce,
  });

  if (runOnce) {
    const successful = await executeMaintenanceCycle();

    if (!successful) {
      process.exitCode = 1;
    }
    return;
  }

  while (isRunning) {
    try {
      await executeMaintenanceCycle();
    } catch (error) {
      console.error("[Maintenance] Unexpected error:", error);
    }

    if (isRunning) {
      await idleWait(MAINTENANCE_CONFIG.INTERVAL_MS);
    }
  }
  console.log("[Maintenance] Worker stopped");
}

// Graceful shutdown
function shutdown(signal: string) {
  if (!isRunning) {
    return;
  }
  console.log(`[Maintenance] Received ${signal}`);
  isRunning = false;
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

// Start worker
startWorker().catch((error) => {
  logger.error("Fatal maintenance worker error", {
    ...getErrorMetadata(error),
  });
  process.exitCode = 1;
});
