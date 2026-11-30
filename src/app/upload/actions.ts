"use server";

import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db-config";
import { files, fileUploadParts } from "@/lib/db-schema";
import { getTotalParts } from "@/lib/upload-config";

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / k ** i) * 100) / 100}${sizes[i]}`;
}

export async function getUploadedFiles() {
  try {
    const uploadedFiles = await db
      .select()
      .from(files)
      .where(isNull(files.deletedAt))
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
    const [deletedFile] = await db
      .update(files)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(files.id, fileId), isNull(files.deletedAt)))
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
          eq(files.status, "failed"),
          isNull(files.deletedAt),
        ),
      )
      .limit(1);

    if (!file) {
      return {
        success: false,
        message: "Failed document not found.",
      };
    }

    const [updatedFile] = await db
      .update(files)
      .set({
        status: "queued",
        progress: 0,
        processedChunks: 0,
        chunkCount: 0,
        errorMessage: null,
        processingStartedAt: null,
        processingCompletedAt: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(files.id, fileId),
          eq(files.status, "failed"),
          isNull(files.deletedAt),

          sql`(
            SELECT COUNT(*)
            FROM ${fileUploadParts}
            WHERE ${fileUploadParts.fileId} = ${fileId}
          ) = ${getTotalParts(file.size)}`,

          sql`(
            SELECT COALESCE(SUM(${fileUploadParts.size}), 0)
            FROM ${fileUploadParts}
            WHERE ${fileUploadParts.fileId} = ${fileId}
          ) = ${file.size}`,
        ),
      )
      .returning({
        id: files.id,
      });

    if (!updatedFile) {
      return {
        success: false,
        message:
          "Unable to retry. The upload is incomplete " +
          "or the file status has changed. " +
          "Refresh the list or upload the PDF again.",
      };
    }

    return {
      success: true,
      message: "PDF queued for processing again.",
    };
  } catch (error) {
    console.error("Retry uploaded file error:", error);

    return {
      success: false,
      message: "Failed to retry PDF processing.",
    };
  }
}
