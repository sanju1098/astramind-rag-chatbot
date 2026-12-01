import { sql } from "drizzle-orm";
import { db } from "./db-config";
import { SECURITY_CONFIG } from "./security-config";

type ReserveUploadInput = {
  userId: string;
  name: string;
  type: string;
  size: number;
};

export async function reserveUpload({
  userId,
  name,
  type,
  size,
}: ReserveUploadInput) {
  const result = await db.execute(sql`
    SELECT reserve_pdf_upload(
      ${userId}::text,
      ${name}::text,
      ${type}::text,
      ${size}::integer,
      ${SECURITY_CONFIG.MAX_USER_STORAGE_BYTES}::bigint,
      ${SECURITY_CONFIG.MAX_FILES_PER_USER}::integer,
      ${SECURITY_CONFIG.MAX_ACTIVE_JOBS_PER_USER}::integer
    ) AS file_id
  `);

  const fileId = result.rows[0]?.file_id;

  if (fileId == null) {
    return {
      success: false as const,
      message: "Storage quota, document limit or active upload limit exceeded.",
    };
  }

  return {
    success: true as const,
    fileId: Number(fileId),
  };
}

export async function getUserStorageUsage(userId: string) {
  const result = await db.execute(sql`
    SELECT
      COALESCE(
        SUM(size),
        0
      ) AS used_bytes,

      COUNT(*) AS file_count,

      COUNT(*) FILTER (
        WHERE status IN (
          'uploading',
          'queued',
          'processing'
        )
      ) AS active_jobs

    FROM files

    WHERE user_id = ${userId}
      AND deleted_at IS NULL
  `);

  const row = result.rows[0];

  return {
    usedBytes: Number(row?.used_bytes ?? 0),
    fileCount: Number(row?.file_count ?? 0),
    activeJobs: Number(row?.active_jobs ?? 0),
    maxBytes: SECURITY_CONFIG.MAX_USER_STORAGE_BYTES,
    maxFiles: SECURITY_CONFIG.MAX_FILES_PER_USER,
    maxActiveJobs: SECURITY_CONFIG.MAX_ACTIVE_JOBS_PER_USER,
  };
}
