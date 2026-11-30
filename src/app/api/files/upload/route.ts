import { and, eq, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db-config";
import { files, fileUploadParts } from "@/lib/db-schema";

import {
  MAX_FILE_SIZE,
  UPLOAD_PART_SIZE,
  getTotalParts,
  validatePdfFile,
} from "@/lib/upload-config";

export const runtime = "nodejs";

const initializeSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.string(),
  size: z.number().int().positive().max(MAX_FILE_SIZE),
});

const completeSchema = z.object({
  fileId: z.number().int().positive(),
});

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

// Initialize upload
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const result = initializeSchema.safeParse(body);

    if (!result.success) {
      return errorResponse(
        "Invalid file details. Maximum file size is 500 MB.",
      );
    }

    const { name, type, size } = result.data;

    const validationError = validatePdfFile({
      name,
      type,
      size,
    });

    if (validationError) {
      return errorResponse(validationError);
    }

    const [file] = await db
      .insert(files)
      .values({
        name,
        type: "application/pdf",
        size,
        status: "uploading",
        progress: 0,
        chunkCount: 0,
        processedChunks: 0,
        lastUploadActivityAt: new Date(),
        dataPurgedAt: null,
      })
      .returning({
        id: files.id,
      });

    return NextResponse.json({
      success: true,
      fileId: file.id,
      totalParts: getTotalParts(size),
    });
  } catch (error) {
    console.error("Initialize upload error:", error);

    return errorResponse("Failed to initialize upload.", 500);
  }
}

// Upload individual part
export async function PUT(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const fileId = Number(searchParams.get("fileId"));
    const partParam = searchParams.get("partNumber");
    const partNumber = Number(partParam);

    if (
      !Number.isSafeInteger(fileId) ||
      fileId <= 0 ||
      partParam === null ||
      !Number.isSafeInteger(partNumber) ||
      partNumber < 0
    ) {
      return errorResponse("Invalid upload parameters.");
    }

    const [file] = await db
      .select()
      .from(files)
      .where(
        and(
          eq(files.id, fileId),
          eq(files.status, "uploading"),
          isNull(files.deletedAt),
        ),
      )
      .limit(1);

    if (!file) {
      return errorResponse("Active upload not found.", 404);
    }

    const totalParts = getTotalParts(file.size);

    if (partNumber >= totalParts) {
      return errorResponse("Invalid part number.");
    }

    const expectedSize = Math.min(
      UPLOAD_PART_SIZE,
      file.size - partNumber * UPLOAD_PART_SIZE,
    );

    const contentLength = request.headers.get("content-length");

    if (contentLength !== null && Number(contentLength) !== expectedSize) {
      return errorResponse("Invalid upload part size.");
    }

    const buffer = Buffer.from(await request.arrayBuffer());

    if (buffer.length !== expectedSize) {
      return errorResponse("Invalid upload part size.");
    }

    // Check PDF signature in the first part.
    if (partNumber === 0 && buffer.subarray(0, 5).toString() !== "%PDF-") {
      return errorResponse("Invalid PDF file.");
    }

    const result = await db.execute(sql`
  WITH active_upload AS (
    UPDATE files

    SET
      last_upload_activity_at = NOW(),
      updated_at = NOW()

    WHERE id = ${fileId}
      AND status = 'uploading'
      AND deleted_at IS NULL
      AND data_purged_at IS NULL

    RETURNING id
  ),

  inserted_part AS (
    INSERT INTO file_upload_parts (
      file_id,
      part_number,
      data,
      size
    )

    SELECT
      active_upload.id,
      ${partNumber},
      decode(
        ${buffer.toString("hex")},
        'hex'
      ),
      ${buffer.length}

    FROM active_upload

    ON CONFLICT (
      file_id,
      part_number
    )
    DO NOTHING

    RETURNING file_id
  )

  SELECT id
  FROM active_upload
`);

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,

          message:
            "Upload has expired or is no longer active. Please upload the PDF again.",
        },
        {
          status: 409,
        },
      );
    }

    return NextResponse.json({
      success: true,
      partNumber,
    });
  } catch (error) {
    console.error("Upload part error:", error);

    return errorResponse("Failed to upload file part.", 500);
  }
}

// Complete upload
export async function PATCH(request: Request) {
  try {
    const result = completeSchema.safeParse(await request.json());

    if (!result.success) {
      return errorResponse("Invalid file ID.");
    }

    const { fileId } = result.data;

    const [file] = await db
      .select()
      .from(files)
      .where(and(eq(files.id, fileId), isNull(files.deletedAt)))
      .limit(1);

    if (!file) {
      return errorResponse("File not found.", 404);
    }

    if (file.status === "queued") {
      return NextResponse.json({
        success: true,
        fileId,
        status: "queued",
      });
    }

    if (file.status !== "uploading") {
      return errorResponse("Invalid file status.", 409);
    }

    const [updated] = await db
      .update(files)
      .set({
        status: "queued",
        progress: 0,
        updatedAt: new Date(),
        errorMessage: null,
      })
      .where(
        and(
          eq(files.id, fileId),
          eq(files.status, "uploading"),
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

    if (!updated) {
      return errorResponse("Upload is incomplete or no longer active.", 409);
    }

    return NextResponse.json({
      success: true,
      fileId,
      status: "queued",
      message: "PDF uploaded and queued for processing.",
    });
  } catch (error) {
    console.error("Complete upload error:", error);

    return errorResponse("Failed to complete upload.", 500);
  }
}
