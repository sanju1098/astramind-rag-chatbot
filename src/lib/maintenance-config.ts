const MINUTE = 60 * 1000;

const HOUR = 60 * MINUTE;

const DAY = 24 * HOUR;

export const MAINTENANCE_CONFIG = {
  INTERVAL_MS: 15 * MINUTE, // Run maintenance every 15 minutes.
  ABANDONED_UPLOAD_RETENTION_MS: 24 * HOUR, // Abandoned uploads expire after 24 hours.
  FAILED_FILE_RETENTION_MS: 7 * DAY, // Failed PDF data expires after 7 days.
  SOFT_DELETED_RETENTION_MS: 30 * DAY, // Soft-deleted files expire after 30 days.
  TEMP_FILE_RETENTION_MS: 48 * HOUR, // Temporary disk directories expire after 48 hours.
  CLEANUP_BATCH_SIZE: 10, // Maximum files processed per cleanup query.
  MAX_BATCHES_PER_TASK: 20, // Prevent unlimited cleanup loops.
  BATCH_DELAY_MS: 1000, // Delay between cleanup batches.
} as const;
