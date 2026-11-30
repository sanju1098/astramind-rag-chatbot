import {
  UPLOAD_PART_SIZE,
  getTotalParts,
  validatePdfFile,
} from "./upload-config";

const UPLOAD_URL = "/api/files/upload";
const MAX_RETRIES = 3;

type UploadResponse = {
  success: boolean;
  message?: string;
  fileId?: number;
  totalParts?: number;
  status?: string;
};

type UploadOptions = {
  onProgress?: (progress: number) => void;
  onInitialized?: (fileId: number) => void;
  signal?: AbortSignal;
};

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

async function parseResponse(response: Response): Promise<UploadResponse> {
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Upload request failed.");
  }

  return result;
}

async function uploadPart(
  fileId: number,
  partNumber: number,
  part: Blob,
  signal?: AbortSignal,
) {
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(
        `${UPLOAD_URL}?fileId=${fileId}&partNumber=${partNumber}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/octet-stream",
          },
          body: part,
          signal,
        },
      );

      if (response.ok) {
        return await parseResponse(response);
      }

      // Do not retry validation errors.
      if (response.status < 500 && response.status !== 429) {
        return await parseResponse(response);
      }

      throw new Error(`Upload failed with status ${response.status}.`);
    } catch (error) {
      if (signal?.aborted || attempt === MAX_RETRIES - 1) {
        throw error;
      }

      await sleep(1000 * 2 ** attempt);
    }
  }

  throw new Error("Upload part failed.");
}

export async function uploadPdf(file: File, options: UploadOptions = {}) {
  const { onProgress, onInitialized, signal } = options;

  const validationError = validatePdfFile(file);

  if (validationError) {
    throw new Error(validationError);
  }

  onProgress?.(0);

  // Step 1: Initialize upload
  const initializeResponse = await fetch(UPLOAD_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: file.name,
      type: file.type,
      size: file.size,
    }),
    signal,
  });

  const initialized = await parseResponse(initializeResponse);

  const fileId = initialized.fileId;

  if (!fileId) {
    throw new Error("Failed to initialize upload.");
  }

  onInitialized?.(fileId);

  // Step 2: Upload each part
  const totalParts = getTotalParts(file.size);

  let uploadedBytes = 0;

  for (let partNumber = 0; partNumber < totalParts; partNumber++) {
    const start = partNumber * UPLOAD_PART_SIZE;

    const end = Math.min(start + UPLOAD_PART_SIZE, file.size);

    const part = file.slice(start, end);

    await uploadPart(fileId, partNumber, part, signal);

    uploadedBytes += part.size;

    const progress = Math.round((uploadedBytes / file.size) * 100);

    onProgress?.(Math.min(progress, 99));
  }

  // Step 3: Complete upload
  const completeResponse = await fetch(UPLOAD_URL, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fileId }),
    signal,
  });

  const completed = await parseResponse(completeResponse);

  onProgress?.(100);

  return completed;
}
