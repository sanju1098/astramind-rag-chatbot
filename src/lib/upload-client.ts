import {
  getTotalParts,
  UPLOAD_PART_SIZE,
  validatePdfFile,
} from "./upload-config";

const UPLOAD_ENDPOINT = "/api/files/upload";

const MAX_RETRIES = 3;

const BASE_RETRY_DELAY_MS = 1000;

type UploadStatus = "queued" | "processing" | "completed";

type UploadOptions = {
  onProgress?: (progress: number) => void;

  onInitialized?: (fileId: number) => void;

  signal?: AbortSignal;
};

type InitializeResponse = {
  success: true;

  fileId: number;

  totalParts: number;

  message: string;
};

type UploadPartResponse = {
  success: true;

  fileId: number;

  partNumber: number;

  message: string;
};

export type UploadResult = {
  success: true;

  fileId: number;

  status: UploadStatus;

  message: string;
};

class UploadError extends Error {
  readonly status: number;

  readonly retryAfter?: number;

  constructor(message: string, status: number, retryAfter?: number) {
    super(message);

    this.name = "UploadError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function sleep(milliseconds: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Upload cancelled.", "AbortError"));

      return;
    }

    const handleAbort = () => {
      clearTimeout(timeout);

      signal?.removeEventListener("abort", handleAbort);

      reject(new DOMException("Upload cancelled.", "AbortError"));
    };

    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", handleAbort);

      resolve();
    }, milliseconds);

    signal?.addEventListener("abort", handleAbort, {
      once: true,
    });
  });
}

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError";
}

function isRetryableError(error: unknown) {
  if (isAbortError(error)) {
    return false;
  }

  if (error instanceof UploadError) {
    return (
      error.status === 408 ||
      error.status === 500 ||
      error.status === 502 ||
      error.status === 503 ||
      error.status === 504
    );
  }

  // Browser fetch network failures.
  return error instanceof TypeError;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new UploadError(
      "Your session has expired. Please sign in again.",
      401,
    );
  }

  if (response.status === 403) {
    throw new UploadError("This upload request is not allowed.", 403);
  }

  if (response.status === 404) {
    throw new UploadError("The document could not be found.", 404);
  }

  if (response.status === 413) {
    throw new UploadError(
      data?.message || "The upload request is too large.",
      413,
    );
  }

  if (response.status === 429) {
    const retryAfterHeader = response.headers.get("Retry-After");

    const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;

    throw new UploadError(
      retryAfter && Number.isFinite(retryAfter)
        ? `Upload limit reached. Try again in ${retryAfter} seconds.`
        : "Upload limit reached. Please try again later.",

      429,

      retryAfter,
    );
  }

  if (!response.ok || !data?.success) {
    throw new UploadError(
      data?.message || "Upload request failed.",

      response.status,
    );
  }

  return data as T;
}

async function withRetry<T>(
  operation: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    signal?.throwIfAborted();

    try {
      return await operation();
    } catch (error) {
      const isLastAttempt = attempt === MAX_RETRIES;

      if (signal?.aborted || isLastAttempt || !isRetryableError(error)) {
        throw error;
      }

      const delay = BASE_RETRY_DELAY_MS * 2 ** attempt;

      await sleep(delay, signal);
    }
  }

  throw new Error("Maximum upload retry attempts exceeded.");
}

/**
 * Initialize an upload.
 *
 * POST is deliberately not retried automatically.
 * A lost response could otherwise create duplicate
 * upload reservations.
 */
async function initializeUpload(
  file: File,
  signal?: AbortSignal,
): Promise<InitializeResponse> {
  const response = await fetch(UPLOAD_ENDPOINT, {
    method: "POST",

    credentials: "same-origin",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      name: file.name,

      type: file.type || "application/pdf",

      size: file.size,
    }),

    signal,
  });

  const result = await parseResponse<InitializeResponse>(response);

  if (
    !Number.isSafeInteger(result.fileId) ||
    result.fileId <= 0 ||
    result.totalParts !== getTotalParts(file.size)
  ) {
    throw new Error("Invalid upload initialization response.");
  }

  return result;
}

/**
 * Upload one binary part.
 *
 * PUT can be retried because the database uses
 * fileId + partNumber as the unique identifier.
 */
async function uploadPart(
  fileId: number,
  partNumber: number,
  part: Blob,
  signal?: AbortSignal,
): Promise<UploadPartResponse> {
  return withRetry(async () => {
    const params = new URLSearchParams({
      fileId: String(fileId),

      partNumber: String(partNumber),
    });

    const response = await fetch(`${UPLOAD_ENDPOINT}?${params.toString()}`, {
      method: "PUT",

      credentials: "same-origin",

      headers: {
        "Content-Type": "application/octet-stream",
      },

      body: part,

      signal,
    });

    return parseResponse<UploadPartResponse>(response);
  }, signal);
}

/**
 * Finalize an upload.
 *
 * PATCH is safe to retry because already-finalized
 * documents return a successful response.
 */
async function completeUpload(
  fileId: number,
  signal?: AbortSignal,
): Promise<UploadResult> {
  return withRetry(async () => {
    const response = await fetch(UPLOAD_ENDPOINT, {
      method: "PATCH",

      credentials: "same-origin",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        fileId,
      }),

      signal,
    });

    return parseResponse<UploadResult>(response);
  }, signal);
}

/**
 * Main PDF upload function.
 */
export async function uploadPdf(
  file: File,
  options: UploadOptions = {},
): Promise<UploadResult> {
  const { onProgress, onInitialized, signal } = options;

  const validationError = validatePdfFile(file);

  if (validationError) {
    throw new Error(validationError);
  }

  signal?.throwIfAborted();

  onProgress?.(0);

  // 1. Reserve storage and create the file record.
  const initialization = await initializeUpload(file, signal);

  const { fileId, totalParts } = initialization;

  onInitialized?.(fileId);

  let uploadedBytes = 0;

  // 2. Upload the PDF in binary parts.
  for (let partNumber = 0; partNumber < totalParts; partNumber++) {
    signal?.throwIfAborted();

    const start = partNumber * UPLOAD_PART_SIZE;

    const end = Math.min(start + UPLOAD_PART_SIZE, file.size);

    const part = file.slice(start, end, "application/octet-stream");

    await uploadPart(fileId, partNumber, part, signal);

    uploadedBytes += part.size;

    const progress = Math.min(
      99,

      Math.round((uploadedBytes / file.size) * 100),
    );

    onProgress?.(progress);
  }

  signal?.throwIfAborted();

  // 3. Validate all parts and queue the job.
  const result = await completeUpload(fileId, signal);

  // 4. Mark browser upload as complete.
  onProgress?.(100);

  return result;
}
