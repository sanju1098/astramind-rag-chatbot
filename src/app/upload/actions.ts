"use server";

import { and, desc, eq, isNull } from "drizzle-orm";
import { chunkContent } from "@/lib/chunking";
import { db } from "@/lib/db-config";
import {
  documents,
  files,
  type InsertDocument,
  type InsertFile,
} from "@/lib/db-schema";
import { generateEmbeddings } from "@/lib/embeddings";
import { extractTextFromBuffer } from "@/lib/pdf-utils";

function sanitizeText(text: string): string {
  return text
    .replace(/[\uD800-\uDFFF]/g, "")
    .replace(/\uFFFD/g, "")
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return (
        code === 0x09 ||
        code === 0x0a ||
        code === 0x0d ||
        (code >= 0x20 && code !== 0x7f)
      );
    })
    .join("")
    .trim();
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / k ** i) * 100) / 100}${sizes[i]}`;
}

export async function getUploadedFiles() {
  try {
    const allFiles = await db
      .select()
      .from(files)
      .where(isNull(files.deletedAt))
      .orderBy(desc(files.createdAt));

    return {
      success: true,
      files: allFiles.map((file) => ({
        ...file,
        formattedSize: formatFileSize(file.size),
      })),
    };
  } catch (error) {
    console.error("Error fetching uploaded files:", error);

    return {
      success: false,
      error: "Failed to fetch uploaded files",
      files: [],
    };
  }
}

export async function deleteUploadedFile(fileId: number) {
  try {
    // Soft delete: mark the file as deleted instead of removing the row
    const [deleted] = await db
      .update(files)
      .set({ deletedAt: new Date() })
      .where(and(eq(files.id, fileId), isNull(files.deletedAt)))
      .returning({ id: files.id });

    if (!deleted) {
      return {
        success: false,
        error: "File not found or already deleted",
      };
    }

    return {
      success: true,
      message: "File deleted successfully",
    };
  } catch (error) {
    console.error("Error deleting file:", error);
    return {
      success: false,
      error: "Failed to delete file",
    };
  }
}
