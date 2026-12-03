export const WORKER_CONFIG = {
  POLL_INTERVAL_MS: 5_000,
  HEARTBEAT_INTERVAL_MS: 15_000,
  LEASE_DURATION_MS: 120_000,
  RECOVERY_INTERVAL_MS: 30_000,
  MAX_ATTEMPTS: 3,
  BASE_RETRY_DELAY_MS: 30_000,
  MAX_RETRY_DELAY_MS: 300_000,
  EMBEDDING_BATCH_SIZE: 90,
  CHUNK_INSERT_BATCH_SIZE: 100, // Number of text chunks saved per database operation
  PDF_PARSE_TIMEOUT_MS: 120_000, // Maximum parser execution time: 30 minutes
  PARSER_MAX_OLD_GENERATION_MB: 512, // Parser thread JavaScript heap limit
  TEMP_DIRECTORY_PREFIX: "astramind-pdf-", // Temporary directory prefix
  EMBEDDING_DELAY_MS: 61_000,
  JOB_COOLDOWN_MS: 61_000,
  WORKFLOW_LEASE_DURATION_MS: 360_000,
} as const;

export function getRetryDelay(attemptCount: number): number {
  const delay =
    WORKER_CONFIG.BASE_RETRY_DELAY_MS * 2 ** Math.max(0, attemptCount - 1);
  return Math.min(delay, WORKER_CONFIG.MAX_RETRY_DELAY_MS);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
