"use server";

import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db-config";
import { files, fileUploadParts } from "@/lib/db-schema";
import { getTotalParts } from "@/lib/upload-config";
import { getCurrentUser } from "@/lib/auth-utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { SECURITY_CONFIG } from "@/lib/security-config";
import { getUserStorageUsage } from "@/lib/storage-quota";

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / k ** i) * 100) / 100}${sizes[i]}`;
}

export async function getUploadedFiles() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        message: "Please sign in to continue.",
        files: [],
      };
    }

    const rateLimit = await checkRateLimit({
      key: `files:list:${user.id}`,
      limit: SECURITY_CONFIG.FILE_LIST_LIMIT,
      windowMs: SECURITY_CONFIG.FILE_LIST_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return {
        success: false,
        message: "Too many requests. Please try again later.",
        files: [],
      };
    }
    const uploadedFiles = await db
      .select({
        id: files.id,
        name: files.name,
        type: files.type,
        size: files.size,

        status: files.status,
        progress: files.progress,

        chunksPrepared: files.chunksPrepared,
        dataPurgedAt: files.dataPurgedAt,
        chunkCount: files.chunkCount,
        processedChunks: files.processedChunks,

        attemptCount: files.attemptCount,
        maxAttempts: files.maxAttempts,
        nextRetryAt: files.nextRetryAt,

        errorMessage: files.errorMessage,

        createdAt: files.createdAt,
        updatedAt: files.updatedAt,
        processingStartedAt: files.processingStartedAt,
        processingCompletedAt: files.processingCompletedAt,
      })
      .from(files)
      .where(and(eq(files.userId, user.id), isNull(files.deletedAt)))
      .orderBy(desc(files.createdAt));

    return {
      success: true,
      files: uploadedFiles.map((file) => ({
        ...file,
        formattedSize: formatFileSize(file.size),
      })),
    };
  } catch (error) {
    console.error("Get uploaded files error:", error);
    return {
      success: false,
      message: "Failed to fetch uploaded files.",
      files: [],
    };
  }
}

export async function deleteUploadedFile(fileId: number) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        message: "Please sign in to continue.",
      };
    }

    if (!Number.isSafeInteger(fileId) || fileId <= 0 || fileId > 2147483647) {
      return {
        success: false,
        message: "Invalid file ID.",
      };
    }

    const rateLimit = await checkRateLimit({
      key: `files:delete:${user.id}`,
      limit: SECURITY_CONFIG.DELETE_LIMIT,
      windowMs: SECURITY_CONFIG.DELETE_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return {
        success: false,
        message: "Too many delete requests. Try again later.",
      };
    }
    const [deletedFile] = await db
      .update(files)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
        workerId: null,
        leaseToken: null,
        heartbeatAt: null,
        leaseExpiresAt: null,
        nextRetryAt: null,
      })
      .where(
        and(
          eq(files.id, fileId),
          eq(files.userId, user.id),
          isNull(files.deletedAt),
        ),
      )
      .returning({ id: files.id });

    if (!deletedFile) {
      return {
        success: false,
        message: "File not found or already deleted.",
      };
    }

    try {
      await db
        .delete(fileUploadParts)
        .where(eq(fileUploadParts.fileId, fileId));
    } catch (error) {
      console.error("Upload parts cleanup failed:", error);
    }

    return {
      success: true,
      message: "File deleted successfully.",
    };
  } catch (error) {
    console.error("Delete file error:", error);
    return {
      success: false,
      message: "Failed to delete file.",
    };
  }
}

export async function retryUploadedFile(fileId: number) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        message: "Please sign in to continue.",
      };
    }

    if (!Number.isSafeInteger(fileId) || fileId <= 0 || fileId > 2147483647) {
      return {
        success: false,
        message: "Invalid file ID.",
      };
    }

    const rateLimit = await checkRateLimit({
      key: `files:retry:${user.id}`,
      limit: SECURITY_CONFIG.RETRY_LIMIT,
      windowMs: SECURITY_CONFIG.RETRY_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return {
        success: false,
        message: "Too many retry requests. Try again later.",
      };
    }
    if (!Number.isSafeInteger(fileId) || fileId <= 0) {
      return {
        success: false,
        message: "Invalid file ID.",
      };
    }

    const [file] = await db
      .select()
      .from(files)
      .where(
        and(
          eq(files.id, fileId),
          eq(files.userId, user.id),
          eq(files.status, "failed"),
          isNull(files.deletedAt),
          isNull(files.dataPurgedAt),
        ),
      )
      .limit(1);

    if (!file) {
      return {
        success: false,
        message: "Failed document not found.",
      };
    }
    if (file.dataPurgedAt) {
      return {
        success: false,
        message:
          "Saved processing data has expired. Please upload the PDF again.",
      };
    }

    const [updatedFile] = await db
      .update(files)
      .set({
        status: "queued",
        // Preserve completed checkpoints.
        progress: sql`
          CASE
            WHEN ${files.chunksPrepared}
            THEN ${files.progress}
            ELSE 0
          END
        `,

        processedChunks: sql`
          CASE
            WHEN ${files.chunksPrepared}
            THEN ${files.processedChunks}
            ELSE 0
          END
        `,

        chunkCount: sql`
          CASE
            WHEN ${files.chunksPrepared}
            THEN ${files.chunkCount}
            ELSE 0
          END
        `,

        attemptCount: 0,
        nextRetryAt: null,
        workerId: null,
        leaseToken: null,
        heartbeatAt: null,
        leaseExpiresAt: null,
        errorMessage: null,
        lastError: null,
        processingStartedAt: null,
        processingCompletedAt: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(files.id, fileId),
          eq(files.status, "failed"),
          isNull(files.deletedAt),
          sql`
            (
              ${files.chunksPrepared} = TRUE
              OR (
                (
                  SELECT COUNT(*)
                  FROM ${fileUploadParts}
                  WHERE
                    ${fileUploadParts.fileId}
                      = ${fileId}
                ) = ${getTotalParts(file.size)}
                AND (
                  SELECT COALESCE(
                    SUM(${fileUploadParts.size}),
                    0
                  )
                  FROM ${fileUploadParts}
                  WHERE
                    ${fileUploadParts.fileId}
                      = ${fileId}
                ) = ${file.size}
              )
            )
          `,
        ),
      )
      .returning({ id: files.id });

    if (!updatedFile) {
      return {
        success: false,
        message:
          "Unable to retry. Upload data is incomplete or the file status has changed.",
      };
    }

    return {
      success: true,
      message: file.chunksPrepared
        ? "PDF queued. Processing will resume from saved progress."
        : "PDF queued for processing again.",
    };
  } catch (error) {
    console.error("Retry uploaded file error:", error);
    return {
      success: false,
      message: "Failed to retry PDF processing.",
    };
  }
}

export async function getStorageUsage() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        success: false as const,
        message: "Please sign in to continue.",
      };
    }

    const usage = await getUserStorageUsage(user.id);
    return {
      success: true as const,
      usage,
    };
  } catch (error) {
    console.error("Storage usage error:", error);
    return {
      success: false as const,
      message: "Unable to retrieve storage usage.",
    };
  }
}
