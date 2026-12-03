import { and, eq, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  forbiddenResponse,
  getRequestUser,
  hasTrustedOrigin,
  unauthorizedResponse,
} from "@/lib/auth-utils";
import { db } from "@/lib/db-config";
import { files, fileUploadParts } from "@/lib/db-schema";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { SECURITY_CONFIG } from "@/lib/security-config";
import { reserveUpload } from "@/lib/storage-quota";
import {
  getTotalParts,
  MAX_FILE_SIZE,
  UPLOAD_PART_SIZE,
  validatePdfFile,
} from "@/lib/upload-config";
import { dispatchPdfWorkflow } from "@/lib/pdf-workflow-dispatch";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_SIZE_MB = MAX_FILE_SIZE / (1024 * 1024);

const initializeSchema = z.object({
  name: z.string().trim().min(1).max(255),
  type: z.string().max(100),
  size: z.number().int().positive().max(MAX_FILE_SIZE),
});

const fileIdSchema = z.coerce.number().int().positive().max(2147483647);

const partNumberSchema = z.coerce
  .number()
  .int()
  .nonnegative()
  .max(getTotalParts(MAX_FILE_SIZE) - 1);

const completeSchema = z.object({
  fileId: z.number().int().positive().max(2147483647),
});

function errorResponse(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function successResponse(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(
    { ...data, success: true },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function internalError() {
  return errorResponse("Something went wrong. Please try again.", 500);
}

async function readLimitedBody(
  request: Request,
  maxBytes: number,
): Promise<Buffer | null> {
  const contentLength = request.headers.get("content-length");

  if (contentLength !== null) {
    const length = Number(contentLength);

    if (!Number.isSafeInteger(length) || length < 0 || length > maxBytes) {
      return null;
    }
  }

  const reader = request.body?.getReader();

  if (!reader) {
    return null;
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }

      chunks.push(value);
    }

    return Buffer.concat(chunks, totalBytes);
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request);

    if (!user) {
      return unauthorizedResponse();
    }

    if (!hasTrustedOrigin(request)) {
      return forbiddenResponse();
    }

    const rateLimit = await checkRateLimit({
      key: `upload:init:${user.id}`,
      limit: SECURITY_CONFIG.UPLOAD_INIT_LIMIT,
      windowMs: SECURITY_CONFIG.UPLOAD_INIT_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return rateLimitResponse(rateLimit.retryAfter);
    }

    const rawBody = await readLimitedBody(request, 16 * 1024);

    if (!rawBody) {
      return errorResponse("Invalid or oversized upload request.", 413);
    }

    let body: unknown;

    try {
      body = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return errorResponse("Invalid JSON request.");
    }

    const parsed = initializeSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        `Invalid PDF metadata. Maximum file size is ${MAX_FILE_SIZE_MB} MB.`,
      );
    }

    const { name, type, size } = parsed.data;

    const validationError = validatePdfFile({
      name,
      type,
      size,
    });

    if (validationError) {
      return errorResponse(validationError);
    }

    const reservation = await reserveUpload({
      userId: user.id,
      name,
      type: "application/pdf",
      size,
    });

    if (!reservation.success) {
      return errorResponse(reservation.message, 409);
    }

    return successResponse({
      fileId: reservation.fileId,
      totalParts: getTotalParts(size),
      message: "Upload initialized.",
    });
  } catch (error) {
    console.error("[Upload] Initialization failed:", error);

    return internalError();
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getRequestUser(request);

    if (!user) {
      return unauthorizedResponse();
    }

    if (!hasTrustedOrigin(request)) {
      return forbiddenResponse();
    }

    const rateLimit = await checkRateLimit({
      key: `upload:part:${user.id}`,
      limit: SECURITY_CONFIG.UPLOAD_PART_LIMIT,
      windowMs: SECURITY_CONFIG.UPLOAD_PART_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return rateLimitResponse(rateLimit.retryAfter);
    }

    const url = new URL(request.url);

    const rawFileId = url.searchParams.get("fileId");
    const rawPartNumber = url.searchParams.get("partNumber");

    if (
      rawFileId === null ||
      rawPartNumber === null ||
      !/^\d+$/.test(rawFileId) ||
      !/^\d+$/.test(rawPartNumber)
    ) {
      return errorResponse("File ID and part number are required.");
    }

    const parsedFileId = fileIdSchema.safeParse(rawFileId);

    const parsedPartNumber = partNumberSchema.safeParse(rawPartNumber);

    if (!parsedFileId.success || !parsedPartNumber.success) {
      return errorResponse("Invalid file ID or part number.");
    }

    const fileId = parsedFileId.data;
    const partNumber = parsedPartNumber.data;

    const [file] = await db
      .select({
        id: files.id,
        size: files.size,
        status: files.status,
      })
      .from(files)
      .where(
        and(
          eq(files.id, fileId),
          eq(files.userId, user.id),
          isNull(files.deletedAt),
          isNull(files.dataPurgedAt),
        ),
      )
      .limit(1);

    if (!file) {
      return errorResponse("Document not found.", 404);
    }

    if (file.status !== "uploading") {
      return errorResponse("This document is not accepting upload parts.", 409);
    }

    const totalParts = getTotalParts(file.size);

    if (partNumber >= totalParts) {
      return errorResponse("Part number is out of range.");
    }

    const expectedSize = Math.min(
      UPLOAD_PART_SIZE,
      file.size - partNumber * UPLOAD_PART_SIZE,
    );

    const buffer = await readLimitedBody(request, expectedSize);

    if (!buffer || buffer.byteLength !== expectedSize) {
      return errorResponse("Invalid upload part size.");
    }

    if (
      partNumber === 0 &&
      buffer.subarray(0, 5).toString("ascii") !== "%PDF-"
    ) {
      return errorResponse("The selected file is not a valid PDF.", 415);
    }

    const hexData = `\\x${buffer.toString("hex")}`;

    const result = await db.execute(sql`
      WITH active_upload AS MATERIALIZED (
        SELECT id
        FROM files
        WHERE id = ${fileId}
          AND user_id = ${user.id}
          AND status = 'uploading'
          AND deleted_at IS NULL
          AND data_purged_at IS NULL
        FOR UPDATE
      ),

      inserted_part AS (
        INSERT INTO file_upload_parts (
          file_id,
          part_number,
          data,
          size
        )

        SELECT
          id,
          ${partNumber},
          ${hexData}::bytea,
          ${buffer.byteLength}
        FROM active_upload

        ON CONFLICT (
          file_id,
          part_number
        )
        DO NOTHING

        RETURNING file_id
      )

      UPDATE files
      SET
        last_upload_activity_at = NOW(),
        updated_at = NOW()
      WHERE id IN (
        SELECT id
        FROM active_upload
      )
      RETURNING id
    `);

    if (!result.rows.length) {
      return errorResponse("Upload is no longer active.", 409);
    }

    return successResponse({
      fileId,
      partNumber,
      message: "Upload part received.",
    });
  } catch (error) {
    console.error("[Upload] Part upload failed:", error);

    return internalError();
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getRequestUser(request);

    if (!user) {
      return unauthorizedResponse();
    }

    if (!hasTrustedOrigin(request)) {
      return forbiddenResponse();
    }

    const rateLimit = await checkRateLimit({
      key: `upload:complete:${user.id}`,
      limit: SECURITY_CONFIG.UPLOAD_COMPLETE_LIMIT,
      windowMs: SECURITY_CONFIG.UPLOAD_COMPLETE_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return rateLimitResponse(rateLimit.retryAfter);
    }

    const rawBody = await readLimitedBody(request, 4096);

    if (!rawBody) {
      return errorResponse(
        "Invalid or oversized upload completion request.",
        413,
      );
    }

    let body: unknown;

    try {
      body = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return errorResponse("Invalid JSON request.");
    }

    const parsed = completeSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("Invalid file ID.");
    }

    const { fileId } = parsed.data;

    const [file] = await db
      .select({
        id: files.id,
        size: files.size,
        status: files.status,
      })
      .from(files)
      .where(
        and(
          eq(files.id, fileId),
          eq(files.userId, user.id),
          isNull(files.deletedAt),
          isNull(files.dataPurgedAt),
        ),
      )
      .limit(1);

    if (!file) {
      return errorResponse("Document not found.", 404);
    }

    if (
      file.status === "queued" ||
      file.status === "processing" ||
      file.status === "completed"
    ) {
      if (file.status === "queued") {
        await dispatchPdfWorkflow(fileId);
      }

      return successResponse({
        fileId,
        status: file.status,
        message: "PDF upload has already been finalized.",
      });
    }

    if (file.status !== "uploading") {
      return errorResponse("This upload cannot be finalized.", 409);
    }

    const expectedParts = getTotalParts(file.size);
    const now = new Date();

    const [queuedFile] = await db
      .update(files)
      .set({
        status: "queued",
        progress: 0,
        processedChunks: 0,
        errorMessage: null,
        lastUploadActivityAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(files.id, fileId),
          eq(files.userId, user.id),
          eq(files.status, "uploading"),
          isNull(files.deletedAt),
          isNull(files.dataPurgedAt),

          sql`
            (
              SELECT COUNT(*)
              FROM ${fileUploadParts}
              WHERE ${fileUploadParts.fileId} = ${fileId}
            ) = ${expectedParts}
          `,

          sql`
            (
              SELECT COALESCE(
                SUM(${fileUploadParts.size}),
                0
              )
              FROM ${fileUploadParts}
              WHERE ${fileUploadParts.fileId} = ${fileId}
            ) = ${file.size}
          `,
        ),
      )
      .returning({
        id: files.id,
        status: files.status,
      });

    if (!queuedFile) {
      const [current] = await db
        .select({
          status: files.status,
        })
        .from(files)
        .where(
          and(
            eq(files.id, fileId),
            eq(files.userId, user.id),
            isNull(files.deletedAt),
            isNull(files.dataPurgedAt),
          ),
        )
        .limit(1);

      if (
        current &&
        (current.status === "queued" ||
          current.status === "processing" ||
          current.status === "completed")
      ) {
        if (current.status === "queued") {
          await dispatchPdfWorkflow(fileId);
        }
        return successResponse({
          fileId,
          status: current.status,
          message: "PDF upload has already been finalized.",
        });
      }
      return errorResponse("Upload is incomplete or no longer active.", 409);
    }

    const workflowStarted = await dispatchPdfWorkflow(queuedFile.id);
    return successResponse({
      fileId: queuedFile.id,
      status: queuedFile.status,
      message: workflowStarted
        ? "PDF uploaded successfully. Processing has been scheduled."
        : "PDF uploaded successfully and queued for background processing.",
    });
  } catch (error) {
    console.error("[Upload] Finalization failed:", error);
    return internalError();
  }
}
